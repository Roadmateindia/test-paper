'use strict';
const { pool } = require('../config/database');

const getGroupNotes = async (groupId) => {
  const [rows] = await pool.execute(
    `SELECT n.id, n.group_id, n.user_id, n.title, n.content, n.image_data, n.created_at,
            u.name AS user_name
     FROM tp_group_notes n
     JOIN tp_users u ON u.id = n.user_id
     WHERE n.group_id = ?
     ORDER BY n.created_at DESC`,
    [groupId]
  );
  return rows;
};

const createNote = async (groupId, userId, title, content, imageData) => {
  const [result] = await pool.execute(
    `INSERT INTO tp_group_notes (group_id, user_id, title, content, image_data) VALUES (?, ?, ?, ?, ?)`,
    [groupId, userId, title, content || '', imageData || null]
  );
  const [rows] = await pool.execute(
    `SELECT n.id, n.group_id, n.user_id, n.title, n.content, n.image_data, n.created_at,
            u.name AS user_name
     FROM tp_group_notes n JOIN tp_users u ON u.id = n.user_id
     WHERE n.id = ?`,
    [result.insertId]
  );
  return rows[0];
};

module.exports = { getGroupNotes, createNote };
