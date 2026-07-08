'use strict';
const { pool } = require('../config/database');
const gamification = require('./gamificationService');

const addDateDays = (dateStr, days) => {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

// Returns { scheduled_date, scheduled_at } for a revision entry.
// When REVISION_DELAY_MINUTES is set, use minutes instead of days so
// testing doesn't require waiting a week.
const revisionTiming = (studyDateStr, days) => {
  const delayMinutes = parseInt(process.env.REVISION_DELAY_MINUTES || '0');
  if (delayMinutes > 0) {
    const scheduledAt = new Date(Date.now() + days * delayMinutes * 60 * 1000);
    const scheduledDate = new Date().toISOString().slice(0, 10); // today
    return {
      scheduled_date: scheduledDate,
      scheduled_at: scheduledAt.toISOString().slice(0, 19).replace('T', ' '),
    };
  }
  return { scheduled_date: addDateDays(studyDateStr, days), scheduled_at: null };
};

const createLog = async (userId, { topic, subject, subject_id, category_id, study_date, notes, time_spent_minutes, group_id }) => {
  const date = study_date || new Date().toISOString().slice(0, 10);

  const [result] = await pool.execute(
    `INSERT INTO tp_study_logs (user_id, group_id, topic, subject, subject_id, category_id, study_date, notes, time_spent_minutes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [userId, group_id || null, topic, subject || null, subject_id || null, category_id || null,
     date, notes || null, time_spent_minutes || 0]
  );
  const logId = result.insertId;

  // Create revision schedules: 7-day, 30-day, 90-day
  const schedules = [
    { type: '7day',  days: 7  },
    { type: '30day', days: 30 },
    { type: '90day', days: 90 },
  ];
  for (const s of schedules) {
    const { scheduled_date, scheduled_at } = revisionTiming(date, s.days);
    await pool.execute(
      `INSERT IGNORE INTO tp_revision_schedules (user_id, study_log_id, revision_type, scheduled_date, scheduled_at)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, logId, s.type, scheduled_date, scheduled_at]
    );
  }

  await gamification.recordStudy(userId, date);

  const delayMinutes = parseInt(process.env.REVISION_DELAY_MINUTES || '0');
  return {
    id: logId, topic, subject, study_date: date, group_id: group_id || null,
    revision_mode: delayMinutes > 0 ? `test (×${delayMinutes} min/day)` : 'normal (7/30/90 days)',
  };
};

const getUserLogs = async (userId, limit = 30, offset = 0) => {
  const [rows] = await pool.execute(`
    SELECT sl.*, sg.name AS group_name,
           (SELECT COUNT(*) FROM tp_peer_papers pp WHERE pp.study_log_id = sl.id) AS has_paper
    FROM tp_study_logs sl
    LEFT JOIN tp_study_groups sg ON sl.group_id = sg.id
    WHERE sl.user_id = ?
    ORDER BY sl.study_date DESC, sl.created_at DESC
    LIMIT ? OFFSET ?
  `, [userId, limit, offset]);
  return rows;
};

const getLogById = async (logId, userId) => {
  const [rows] = await pool.execute(
    `SELECT sl.*, sg.name AS group_name FROM tp_study_logs sl
     LEFT JOIN tp_study_groups sg ON sl.group_id = sg.id
     WHERE sl.id = ? AND sl.user_id = ?`,
    [logId, userId]
  );
  return rows[0] || null;
};

module.exports = { createLog, getUserLogs, getLogById };
