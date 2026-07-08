'use strict';
const { pool } = require('../config/database');

// A revision is "due" when:
//   - scheduled_at is set (test-mode) and <= now
//   - or scheduled_at is null (normal mode) and scheduled_date <= today
const DUE_CONDITION = `(
  (rs.scheduled_at IS NOT NULL AND rs.scheduled_at <= UTC_TIMESTAMP())
  OR (rs.scheduled_at IS NULL AND rs.scheduled_date <= CURDATE())
)`;

const getPendingRevisions = async (userId) => {
  const [rows] = await pool.execute(`
    SELECT rs.id, rs.revision_type, rs.scheduled_date, rs.scheduled_at, rs.status, rs.peer_paper_id,
           sl.topic, sl.subject, sl.study_date, sl.id AS study_log_id,
           pp.title AS paper_title,
           (SELECT COUNT(*) FROM tp_peer_paper_questions WHERE paper_id = pp.id) AS question_count
    FROM tp_revision_schedules rs
    JOIN tp_study_logs sl ON rs.study_log_id = sl.id
    LEFT JOIN tp_peer_papers pp ON rs.peer_paper_id = pp.id
    WHERE rs.user_id = ? AND rs.status != 'completed'
    ORDER BY COALESCE(rs.scheduled_at, rs.scheduled_date) ASC
  `, [userId]);

  const due = rows.filter((r) => {
    if (r.scheduled_at) return new Date(r.scheduled_at) <= new Date();
    return r.scheduled_date <= new Date().toISOString().slice(0, 10);
  });
  const upcoming = rows.filter((r) => {
    if (r.scheduled_at) return new Date(r.scheduled_at) > new Date();
    return r.scheduled_date > new Date().toISOString().slice(0, 10);
  });

  return { due, upcoming };
};

const getCompletedRevisions = async (userId, limit = 20) => {
  const [rows] = await pool.execute(`
    SELECT rs.id, rs.revision_type, rs.scheduled_date, rs.scheduled_at,
           sl.topic, sl.subject, sl.study_date
    FROM tp_revision_schedules rs
    JOIN tp_study_logs sl ON rs.study_log_id = sl.id
    WHERE rs.user_id = ? AND rs.status = 'completed'
    ORDER BY COALESCE(rs.scheduled_at, rs.scheduled_date) DESC
    LIMIT ?
  `, [userId, limit]);
  return rows;
};

const markCompleted = async (revisionId, userId) => {
  await pool.execute(
    `UPDATE tp_revision_schedules SET status = 'completed' WHERE id = ? AND user_id = ?`,
    [revisionId, userId]
  );
};

// Used by cron + manual trigger — finds all pending revisions that are now due.
// Returns full study log context so auto-revision papers can be generated.
const findDueRevisions = async () => {
  const [rows] = await pool.execute(`
    SELECT rs.id, rs.revision_type, rs.user_id, rs.peer_paper_id, rs.study_log_id,
           sl.topic, sl.subject, sl.study_date, sl.group_id, sl.subject_id, sl.category_id
    FROM tp_revision_schedules rs
    JOIN tp_study_logs sl ON rs.study_log_id = sl.id
    WHERE rs.status = 'pending'
    AND ${DUE_CONDITION}
  `);
  return rows;
};

module.exports = { getPendingRevisions, getCompletedRevisions, markCompleted, findDueRevisions };
