'use strict';
const { pool } = require('../config/database');
const notifService = require('./notificationService');

const getGroupMessages = async (groupId, limit = 50, afterId = 0) => {
  const [rows] = await pool.execute(
    `SELECT gm.id, gm.user_id, gm.message, gm.created_at,
            u.name AS user_name
     FROM tp_group_messages gm
     JOIN tp_users u ON u.id = gm.user_id
     WHERE gm.group_id = ? AND gm.id > ?
     ORDER BY gm.created_at ASC
     LIMIT ?`,
    [groupId, afterId, limit]
  );
  return rows;
};

const sendGroupMessage = async (groupId, userId, message) => {
  const [result] = await pool.execute(
    `INSERT INTO tp_group_messages (group_id, user_id, message) VALUES (?, ?, ?)`,
    [groupId, userId, message]
  );
  const [rows] = await pool.execute(
    `SELECT gm.id, gm.user_id, gm.message, gm.created_at, u.name AS user_name
     FROM tp_group_messages gm JOIN tp_users u ON u.id = gm.user_id
     WHERE gm.id = ?`,
    [result.insertId]
  );
  const msg = rows[0];
  // Notify all other group members
  try {
    const [members] = await pool.execute(
      `SELECT user_id FROM tp_group_members WHERE group_id = ? AND user_id != ?`,
      [groupId, userId]
    );
    const preview = message.length > 80 ? message.substring(0, 80) + '…' : message;
    await Promise.all(members.map(m =>
      notifService.create(m.user_id, 'group_message', `New message in group`, `${msg.user_name}: ${preview}`, { groupId })
    ));
  } catch (_) { /* never block message delivery */ }
  return msg;
};

const getDirectMessages = async (userId1, userId2, limit = 50, afterId = 0) => {
  const [rows] = await pool.execute(
    `SELECT dm.id, dm.from_id, dm.to_id, dm.message, dm.is_read, dm.created_at,
            u.name AS from_name
     FROM tp_direct_messages dm
     JOIN tp_users u ON u.id = dm.from_id
     WHERE ((dm.from_id = ? AND dm.to_id = ?) OR (dm.from_id = ? AND dm.to_id = ?))
       AND dm.id > ?
     ORDER BY dm.created_at ASC
     LIMIT ?`,
    [userId1, userId2, userId2, userId1, afterId, limit]
  );
  // Mark as read
  await pool.execute(
    `UPDATE tp_direct_messages SET is_read = 1 WHERE from_id = ? AND to_id = ? AND is_read = 0`,
    [userId2, userId1]
  );
  return rows;
};

const sendDirectMessage = async (fromId, toId, message) => {
  const [result] = await pool.execute(
    `INSERT INTO tp_direct_messages (from_id, to_id, message) VALUES (?, ?, ?)`,
    [fromId, toId, message]
  );
  const [rows] = await pool.execute(
    `SELECT dm.id, dm.from_id, dm.to_id, dm.message, dm.is_read, dm.created_at,
            u.name AS from_name
     FROM tp_direct_messages dm JOIN tp_users u ON u.id = dm.from_id
     WHERE dm.id = ?`,
    [result.insertId]
  );
  const msg = rows[0];
  // Notify the recipient
  try {
    const preview = message.length > 80 ? message.substring(0, 80) + '…' : message;
    await notifService.create(toId, 'direct_message', `New message from ${msg.from_name}`, preview, { fromId });
  } catch (_) { /* never block message delivery */ }
  return msg;
};

const getUnreadDMCount = async (userId) => {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS cnt FROM tp_direct_messages WHERE to_id = ? AND is_read = 0`,
    [userId]
  );
  return rows[0].cnt;
};

module.exports = { getGroupMessages, sendGroupMessage, getDirectMessages, sendDirectMessage, getUnreadDMCount };
