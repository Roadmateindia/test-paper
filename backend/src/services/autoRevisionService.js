'use strict';
const { pool } = require('../config/database');
const logger = require('../config/logger');

// Fuzzy-match topic/subject text against the subjects table
const findMatchingSubject = async (topic, subject, categoryId) => {
  const terms = [subject, topic].filter(Boolean).map((t) => `%${t.toLowerCase()}%`);
  for (const term of terms) {
    const catClause = categoryId ? 'AND category_id = ?' : '';
    const params = categoryId ? [term, term, categoryId] : [term, term];
    const [rows] = await pool.execute(
      `SELECT id FROM tp_subjects WHERE is_active = 1
       AND (LOWER(name) LIKE ? OR LOWER(slug) LIKE ?) ${catClause}
       LIMIT 1`,
      params
    );
    if (rows.length > 0) return rows[0].id;
  }
  return null;
};

// Pull random questions from question bank matching subject/category
const fetchQuestions = async (subjectId, categoryId, count = 10) => {
  if (subjectId) {
    const [rows] = await pool.execute(
      `SELECT id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation
       FROM tp_questions WHERE subject_id = ? AND is_active = 1
       ORDER BY RAND() LIMIT ?`,
      [subjectId, count]
    );
    if (rows.length >= 3) return rows;
  }
  if (categoryId) {
    const [rows] = await pool.execute(
      `SELECT id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation
       FROM tp_questions WHERE category_id = ? AND is_active = 1
       ORDER BY RAND() LIMIT ?`,
      [categoryId, count]
    );
    return rows;
  }
  return [];
};

// Assign paper to the studying user + all group members
const assignToAll = async (paperId, groupId, creatorId) => {
  const dueDate = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);

  // Always assign back to the creator (self-revision)
  await pool.execute(
    `INSERT IGNORE INTO tp_peer_paper_assignments (paper_id, assigned_to, assigned_by, due_date)
     VALUES (?, ?, ?, ?)`,
    [paperId, creatorId, creatorId, dueDate]
  );

  // Also assign to all other group members
  if (groupId) {
    const [members] = await pool.execute(
      `SELECT user_id FROM tp_group_members WHERE group_id = ? AND user_id != ?`,
      [groupId, creatorId]
    );
    for (const m of members) {
      await pool.execute(
        `INSERT IGNORE INTO tp_peer_paper_assignments (paper_id, assigned_to, assigned_by, due_date)
         VALUES (?, ?, ?, ?)`,
        [paperId, m.user_id, creatorId, dueDate]
      );
    }
    return members.length;
  }
  return 0;
};

/**
 * Auto-generate a revision paper for a due revision schedule entry.
 * Returns the created paper, or null if not enough questions were found.
 */
const generateRevisionPaper = async (revision) => {
  const { id: revisionId, revision_type, user_id, topic, subject, study_date, group_id, subject_id, category_id } = revision;

  const typeLabel = { '7day': '7-Day', '30day': '30-Day', '90day': '90-Day' }[revision_type] || 'Revision';

  // 1. Find questions
  const matchedSubjectId = subject_id || await findMatchingSubject(topic, subject, category_id);
  const questions = await fetchQuestions(matchedSubjectId, category_id, 10);

  if (questions.length < 3) {
    logger.info(`AutoRevision: not enough questions for "${topic}" (${questions.length} found) — skipping paper generation`);
    return null;
  }

  // 2. Create the peer paper
  const title = `${typeLabel} Revision: ${topic}`;
  const safeGroupId = group_id || null;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [paperRes] = await conn.execute(
      `INSERT INTO tp_peer_papers (group_id, created_by, title, topic, status)
       VALUES (?, ?, ?, ?, 'published')`,
      [safeGroupId, user_id, title, topic]
    );
    const paperId = paperRes.insertId;

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      await conn.execute(
        `INSERT INTO tp_peer_paper_questions
         (paper_id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation, question_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [paperId, q.question_text, q.option_a, q.option_b, q.option_c || null, q.option_d || null,
         q.correct_option, q.explanation || null, i]
      );
    }

    // Link this auto-paper back to the revision schedule
    await conn.execute(
      `UPDATE tp_revision_schedules SET peer_paper_id = ? WHERE id = ?`,
      [paperId, revisionId]
    );

    await conn.commit();

    return paperId;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    // Release before calling pool.execute() in assignToAll
    conn.release();
  }

  // Secondary ops run after conn is released
  const memberCount = await assignToAll(paperId, safeGroupId, user_id).catch((e) => {
    logger.error(`AutoRevision assignToAll failed for paper ${paperId}: ${e.message}`);
    return 0;
  });

  logger.info(`AutoRevision: created paper #${paperId} "${title}" with ${questions.length}Q, assigned to ${memberCount + 1} users`);
  return { id: paperId, title, question_count: questions.length };
};

module.exports = { generateRevisionPaper };
