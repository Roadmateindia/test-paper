'use strict';
const { pool } = require('../config/database');
const gamification = require('./gamificationService');
const notifService = require('./notificationService');
const logger = require('../config/logger');

// Assign paper to all other group members
const assignToGroupMembers = async (paperId, groupId, creatorId) => {
  const [members] = await pool.execute(
    `SELECT user_id FROM tp_group_members WHERE group_id = ? AND user_id != ?`,
    [groupId, creatorId]
  );
  if (members.length === 0) return;

  const dueDate = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  for (const m of members) {
    await pool.execute(
      `INSERT INTO tp_peer_paper_assignments (paper_id, assigned_to, assigned_by, due_date)
       VALUES (?, ?, ?, ?)`,
      [paperId, m.user_id, creatorId, dueDate]
    );
  }

  // Notify assignees
  const [papers] = await pool.execute(`SELECT title, topic FROM tp_peer_papers WHERE id = ?`, [paperId]);
  const paper = papers[0];
  for (const m of members) {
    await notifService.create(
      m.user_id,
      'paper_assigned',
      `New paper assigned: ${paper.title}`,
      `A peer paper on "${paper.topic}" has been assigned to you.`,
      { paper_id: paperId }
    );
  }
};

const createPaper = async (userId, { group_id, study_log_id, title, topic, questions }) => {
  if (!questions || questions.length < 1) throw new Error('At least 1 question required');

  const conn = await pool.getConnection();
  let paperId;
  try {
    await conn.beginTransaction();

    const [result] = await conn.execute(
      `INSERT INTO tp_peer_papers (group_id, created_by, study_log_id, title, topic)
       VALUES (?, ?, ?, ?, ?)`,
      [group_id, userId, study_log_id || null, title, topic]
    );
    paperId = result.insertId;

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      await conn.execute(
        `INSERT INTO tp_peer_paper_questions
         (paper_id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation, question_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [paperId, q.question_text, q.option_a, q.option_b, q.option_c || null, q.option_d || null,
         q.correct_option.toLowerCase(), q.explanation || null, i]
      );
    }

    // Link to revision schedules for the study log
    if (study_log_id) {
      await conn.execute(
        `UPDATE tp_revision_schedules SET peer_paper_id = ?
         WHERE study_log_id = ? AND user_id = ?`,
        [paperId, study_log_id, userId]
      );
    }

    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  // Assign to group members and award XP — runs after connection is released
  if (group_id) {
    await assignToGroupMembers(paperId, group_id, userId).catch((e) => {
      logger.error(`Assignment failed for paper ${paperId}: ${e.message}`);
    });
  }
  await gamification.recordPaperCreated(userId, questions.length).catch(() => {});

  return paperId;
};

const getPaperById = async (paperId) => {
  const [papers] = await pool.execute(
    `SELECT pp.*, u.name AS creator_name, sg.name AS group_name
     FROM tp_peer_papers pp
     JOIN tp_users u ON pp.created_by = u.id
     JOIN tp_study_groups sg ON pp.group_id = sg.id
     WHERE pp.id = ?`,
    [paperId]
  );
  if (papers.length === 0) return null;

  const [questions] = await pool.execute(
    `SELECT id, paper_id, question_text, option_a, option_b, option_c, option_d,
            LOWER(correct_option) AS correct_option, explanation, question_order
     FROM tp_peer_paper_questions WHERE paper_id = ? ORDER BY question_order`,
    [paperId]
  );

  return { ...papers[0], questions };
};

const getAssignedPapers = async (userId) => {
  const [rows] = await pool.execute(`
    SELECT ppa.id AS assignment_id, ppa.status, ppa.due_date, ppa.assigned_at,
           pp.id AS paper_id, pp.title, pp.topic, pp.created_at,
           u.name AS creator_name, sg.name AS group_name,
           (SELECT COUNT(*) FROM tp_peer_paper_questions WHERE paper_id = pp.id) AS question_count,
           (SELECT submitted_at FROM tp_peer_paper_attempts WHERE assignment_id = ppa.id) AS submitted_at,
           (SELECT score FROM tp_peer_paper_attempts WHERE assignment_id = ppa.id) AS score
    FROM tp_peer_paper_assignments ppa
    JOIN tp_peer_papers pp ON ppa.paper_id = pp.id
    JOIN tp_users u ON pp.created_by = u.id
    JOIN tp_study_groups sg ON pp.group_id = sg.id
    WHERE ppa.assigned_to = ?
    ORDER BY ppa.assigned_at DESC
  `, [userId]);
  return rows;
};

const getCreatedPapers = async (userId) => {
  const [rows] = await pool.execute(`
    SELECT pp.id, pp.title, pp.topic, pp.created_at, pp.group_id,
           sg.name AS group_name,
           (SELECT COUNT(*) FROM tp_peer_paper_questions WHERE paper_id = pp.id) AS question_count,
           (SELECT COUNT(*) FROM tp_peer_paper_assignments WHERE paper_id = pp.id) AS assigned_count,
           (SELECT COUNT(*) FROM tp_peer_paper_assignments WHERE paper_id = pp.id AND status = 'completed') AS completed_count
    FROM tp_peer_papers pp
    JOIN tp_study_groups sg ON pp.group_id = sg.id
    WHERE pp.created_by = ?
    ORDER BY pp.created_at DESC
  `, [userId]);
  return rows;
};

const startAttempt = async (assignmentId, userId) => {
  const [assignments] = await pool.execute(
    `SELECT ppa.*, pp.id AS paper_id
     FROM tp_peer_paper_assignments ppa
     JOIN tp_peer_papers pp ON ppa.paper_id = pp.id
     WHERE ppa.id = ? AND ppa.assigned_to = ?`,
    [assignmentId, userId]
  );
  if (assignments.length === 0) throw new Error('Assignment not found');
  const assignment = assignments[0];

  // Check for existing attempt
  const [existing] = await pool.execute(
    `SELECT id, submitted_at FROM tp_peer_paper_attempts WHERE assignment_id = ?`,
    [assignmentId]
  );
  if (existing.length > 0 && existing[0].submitted_at) {
    throw new Error('Already submitted');
  }
  if (existing.length > 0) {
    return { attempt_id: existing[0].id, paper_id: assignment.paper_id };
  }

  const [result] = await pool.execute(
    `INSERT INTO tp_peer_paper_attempts (assignment_id, user_id, started_at) VALUES (?, ?, UTC_TIMESTAMP())`,
    [assignmentId, userId]
  );

  await pool.execute(
    `UPDATE tp_peer_paper_assignments SET status = 'in_progress' WHERE id = ?`,
    [assignmentId]
  );

  return { attempt_id: result.insertId, paper_id: assignment.paper_id };
};

const submitAttempt = async (attemptId, userId, answers) => {
  // Fix: ppa.id AS assignment_id (ppa has no "assignment_id" column — its PK is "id")
  const [attempts] = await pool.execute(
    `SELECT ppa_t.*, ppa.paper_id, ppa.id AS assignment_id
     FROM tp_peer_paper_attempts ppa_t
     JOIN tp_peer_paper_assignments ppa ON ppa_t.assignment_id = ppa.id
     WHERE ppa_t.id = ? AND ppa_t.user_id = ?`,
    [attemptId, userId]
  );
  if (attempts.length === 0) throw new Error('Attempt not found');
  const attempt = attempts[0];
  if (attempt.submitted_at) throw new Error('Already submitted');

  const [questions] = await pool.execute(
    `SELECT id, correct_option FROM tp_peer_paper_questions WHERE paper_id = ?`,
    [attempt.paper_id]
  );

  let correct = 0;
  let incorrect = 0;
  const answerMap = {};
  for (const a of answers) {
    answerMap[a.question_id] = a.answer?.toLowerCase();
  }

  for (const q of questions) {
    const userAns = answerMap[q.id];
    // Normalise to lowercase so 'A'==='a' works across user-created and auto-generated papers
    const isCorrect = userAns === q.correct_option?.toLowerCase();
    if (userAns) {
      if (isCorrect) correct++;
      else incorrect++;
    }
    await pool.execute(
      `INSERT INTO tp_peer_paper_answers (attempt_id, question_id, user_answer, is_correct)
       VALUES (?, ?, ?, ?)`,
      [attemptId, q.id, userAns || null, isCorrect ? 1 : 0]
    );
  }

  const score = questions.length > 0 ? (correct / questions.length) * 100 : 0;
  const startedAt = attempt.started_at ? new Date(attempt.started_at) : new Date();
  const timeTaken = Math.floor((Date.now() - startedAt.getTime()) / 1000);

  await pool.execute(
    `UPDATE tp_peer_paper_attempts
     SET score = ?, total_questions = ?, correct_count = ?, incorrect_count = ?,
         submitted_at = UTC_TIMESTAMP(), time_taken_seconds = ?
     WHERE id = ?`,
    [score.toFixed(2), questions.length, correct, incorrect, timeTaken, attemptId]
  );

  await pool.execute(
    `UPDATE tp_peer_paper_assignments SET status = 'completed' WHERE id = ?`,
    [attempt.assignment_id]
  );

  await gamification.recordPaperSolved(userId, correct);

  return { score: parseFloat(score.toFixed(2)), correct, incorrect, total: questions.length };
};

const getAttemptResult = async (attemptId, userId) => {
  const [attempts] = await pool.execute(`
    SELECT ppa_t.*, pp.title, pp.topic
    FROM tp_peer_paper_attempts ppa_t
    JOIN tp_peer_paper_assignments ppa ON ppa_t.assignment_id = ppa.id
    JOIN tp_peer_papers pp ON ppa.paper_id = pp.id
    WHERE ppa_t.id = ? AND ppa_t.user_id = ?
  `, [attemptId, userId]);
  if (attempts.length === 0) return null;
  const attempt = attempts[0];

  const [answers] = await pool.execute(`
    SELECT ppa.question_id, ppa.user_answer, ppa.is_correct,
           ppq.question_text, ppq.option_a, ppq.option_b, ppq.option_c, ppq.option_d,
           LOWER(ppq.correct_option) AS correct_option, ppq.explanation,
           ppae.user_explanation
    FROM tp_peer_paper_answers ppa
    JOIN tp_peer_paper_questions ppq ON ppa.question_id = ppq.id
    LEFT JOIN tp_peer_paper_answer_explanations ppae
      ON ppae.attempt_id = ppa.attempt_id AND ppae.question_id = ppa.question_id
    WHERE ppa.attempt_id = ?
    ORDER BY ppq.question_order
  `, [attemptId]);

  return { ...attempt, answers };
};

module.exports = {
  createPaper, getPaperById, getAssignedPapers, getCreatedPapers,
  startAttempt, submitAttempt, getAttemptResult,
};
