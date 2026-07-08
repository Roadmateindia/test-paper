'use strict';
const { pool } = require('../config/database');

const create = async (userId, type, title, body, data = {}) => {
  await pool.execute(
    `INSERT INTO tp_notifications (user_id, type, title, body, data) VALUES (?, ?, ?, ?, ?)`,
    [userId, type, title, body, JSON.stringify(data)]
  );
};

const getForUser = async (userId, limit = 30) => {
  const [rows] = await pool.execute(
    `SELECT id, type, title, body, data, is_read, created_at
     FROM tp_notifications
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [userId, limit]
  );
  return rows.map((r) => ({ ...r, data: r.data ? JSON.parse(r.data) : {} }));
};

const getUnreadCount = async (userId) => {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) as cnt FROM tp_notifications WHERE user_id = ? AND is_read = 0`,
    [userId]
  );
  return rows[0].cnt;
};

const markAllRead = async (userId) => {
  await pool.execute(
    `UPDATE tp_notifications SET is_read = 1 WHERE user_id = ?`,
    [userId]
  );
};

const markRead = async (notifId, userId) => {
  await pool.execute(
    `UPDATE tp_notifications SET is_read = 1 WHERE id = ? AND user_id = ?`,
    [notifId, userId]
  );
};

module.exports = { create, getForUser, getUnreadCount, markAllRead, markRead };
