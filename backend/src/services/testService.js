const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');

const getQuestionsForUser = async (userId, categoryId, subjectId, count) => {
  let rows;

  if (subjectId) {
    ({ rows } = await db.query(`
      SELECT q.id, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d,
             q.correct_option, q.difficulty, q.explanation
      FROM tp_questions q
      WHERE q.category_id = ? AND q.subject_id = ? AND q.is_active = 1
        AND q.id NOT IN (
          SELECT question_id FROM tp_user_question_history WHERE user_id = ?
        )
      ORDER BY RAND()
      LIMIT ?
    `, [categoryId, subjectId, userId, count]));
  } else {
    ({ rows } = await db.query(`
      SELECT q.id, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d,
             q.correct_option, q.difficulty, q.explanation
      FROM tp_questions q
      WHERE q.category_id = ? AND q.is_active = 1
        AND q.id NOT IN (
          SELECT question_id FROM tp_user_question_history WHERE user_id = ?
        )
      ORDER BY RAND()
      LIMIT ?
    `, [categoryId, userId, count]));
  }

  // Supplement with already-seen questions if not enough unseen ones
  if (rows.length < count) {
    const needed = count - rows.length;
    const excludeIds = rows.map(r => r.id);
    const placeholders = excludeIds.length > 0 ? excludeIds.map(() => '?').join(',') : "'__none__'";
    const { rows: fallback } = await db.query(`
      SELECT q.id, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d,
             q.correct_option, q.difficulty, q.explanation
      FROM tp_questions q
      WHERE q.category_id = ? AND q.is_active = 1
        AND q.id NOT IN (${placeholders})
      ORDER BY RAND()
      LIMIT ?
    `, [categoryId, ...excludeIds, needed]);
    rows = [...rows, ...fallback];
    if (fallback.length > 0) {
      logger.warn(`User ${userId}: recycled ${fallback.length} already-seen questions`);
    }
  }

  return rows;
};

const createTest = async ({ userId, categoryId, subjectId = null, numQuestions, timeLimitMinutes }) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const { rows: users } = await client.query(
      'SELECT id, category_id FROM tp_users WHERE id = ? AND is_active = 1', [userId]
    );
    if (!users.length) throw new Error('User not found');

    const effectiveCategoryId = categoryId || users[0].category_id;
    if (!effectiveCategoryId) throw new Error('No category selected');

    const questions = await getQuestionsForUser(userId, effectiveCategoryId, subjectId, numQuestions);
    if (questions.length === 0) throw new Error('No questions available for this category');

    const testId = uuidv4();
    const expiresAt = new Date(Date.now() + timeLimitMinutes * 60 * 1000);
    const expiresAtStr = expiresAt.toISOString().slice(0, 19).replace('T', ' ');

    const { rows: cats } = await client.query('SELECT name FROM tp_categories WHERE id = ?', [effectiveCategoryId]);
    const catName = cats[0]?.name || 'Test';

    await client.query(`
      INSERT INTO tp_tests (id, user_id, category_id, subject_id, title, total_questions, time_limit_minutes, status, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)
    `, [testId, userId, effectiveCategoryId, subjectId, `${catName} - Practice Test`, questions.length, timeLimitMinutes, expiresAtStr]);

    for (let i = 0; i < questions.length; i++) {
      await client.query(
        'INSERT INTO tp_test_questions (id, test_id, question_id, question_order) VALUES (?, ?, ?, ?)',
        [uuidv4(), testId, questions[i].id, i + 1]
      );
    }

    await client.query('COMMIT');

    return {
      testId,
      totalQuestions: questions.length,
      timeLimitMinutes,
      expiresAt,
      questions: questions.map(({ correct_option, explanation, ...q }) => q),
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const startTest = async (testId, userId) => {
  await db.query(`
    UPDATE tp_tests SET status = 'active', started_at = COALESCE(started_at, NOW())
    WHERE id = ? AND user_id = ? AND status IN ('pending', 'active')
  `, [testId, userId]);

  const { rows } = await db.query(
    "SELECT * FROM tp_tests WHERE id = ? AND user_id = ? AND status = 'active'",
    [testId, userId]
  );
  if (!rows.length) throw new Error('Test not found or not accessible');
  return rows[0];
};

const submitTest = async (testId, userId, answers) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const { rows: tests } = await client.query(
      `SELECT * FROM tp_tests WHERE id = ? AND user_id = ? AND status IN ('active','pending')`,
      [testId, userId]
    );
    if (!tests.length) throw new Error('Test not found or already submitted');
    const test = tests[0];

    const { rows: testQuestions } = await client.query(`
      SELECT tq.id, tq.question_id, tq.question_order, q.correct_option
      FROM tp_test_questions tq
      JOIN tp_questions q ON q.id = tq.question_id
      WHERE tq.test_id = ?
    `, [testId]);

    let correct = 0, incorrect = 0, skipped = 0;

    for (const tq of testQuestions) {
      const userAnswer = answers[tq.question_id] || null;
      const isCorrect = userAnswer ? (userAnswer.toUpperCase() === tq.correct_option ? 1 : 0) : null;

      if (!userAnswer) skipped++;
      else if (isCorrect) correct++;
      else incorrect++;

      await client.query(`
        UPDATE tp_test_questions SET user_answer = ?, is_correct = ?, answered_at = NOW()
        WHERE id = ?
      `, [userAnswer, isCorrect, tq.id]);
    }

    const attempted = correct + incorrect;
    const score = testQuestions.length > 0 ? (correct / testQuestions.length) * 100 : 0;
    const startedAt = test.started_at ? new Date(test.started_at) : new Date();
    const timeTaken = Math.floor((Date.now() - startedAt.getTime()) / 1000);

    await client.query(`UPDATE tp_tests SET status = 'completed', submitted_at = NOW() WHERE id = ?`, [testId]);

    const resultId = uuidv4();
    await client.query(`
      INSERT INTO tp_test_results (id, test_id, user_id, total_questions, attempted, correct, incorrect, skipped, score, time_taken_seconds)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [resultId, testId, userId, testQuestions.length, attempted, correct, incorrect, skipped, score.toFixed(2), timeTaken]);

    for (const tq of testQuestions) {
      await client.query(`
        INSERT IGNORE INTO tp_user_question_history (id, user_id, question_id, test_id)
        VALUES (?, ?, ?, ?)
      `, [uuidv4(), userId, tq.question_id, testId]);
    }

    await client.query('COMMIT');

    return { resultId, testId, totalQuestions: testQuestions.length, attempted, correct, incorrect, skipped, score: parseFloat(score.toFixed(2)), timeTakenSeconds: timeTaken };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

const getTestResult = async (testId, userId) => {
  const { rows: results } = await db.query(
    'SELECT * FROM tp_test_results WHERE test_id = ? AND user_id = ?',
    [testId, userId]
  );
  if (!results.length) throw new Error('Result not found');

  const { rows: questions } = await db.query(`
    SELECT tq.question_order, tq.user_answer, tq.is_correct,
           q.question_text, q.option_a, q.option_b, q.option_c, q.option_d,
           q.correct_option, q.explanation, q.difficulty
    FROM tp_test_questions tq
    JOIN tp_questions q ON q.id = tq.question_id
    WHERE tq.test_id = ?
    ORDER BY tq.question_order
  `, [testId]);

  return { ...results[0], questions };
};

module.exports = { createTest, startTest, submitTest, getTestResult };
