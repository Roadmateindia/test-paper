'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');
const { pool } = require('../config/database');

const router = express.Router();

// User: submit a request (question or subject)
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { type, category_id, subject_id, topic, subject_name, message } = req.body;
    if (!type || !['question', 'subject'].includes(type)) {
      return res.status(400).json({ success: false, message: 'type must be "question" or "subject"' });
    }
    if (!message?.trim()) {
      return res.status(400).json({ success: false, message: 'message is required' });
    }
    if (type === 'question' && !topic?.trim()) {
      return res.status(400).json({ success: false, message: 'topic is required for question requests' });
    }
    if (type === 'subject' && !subject_name?.trim()) {
      return res.status(400).json({ success: false, message: 'subject_name is required for subject requests' });
    }

    const [result] = await pool.execute(
      `INSERT INTO tp_user_requests (user_id, type, category_id, subject_id, topic, subject_name, message)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, type, category_id || null, subject_id || null,
       topic?.trim() || null, subject_name?.trim() || null, message.trim()]
    );

    res.status(201).json({ success: true, request_id: result.insertId });
  } catch (e) { next(e); }
});

// User: get their own requests
router.get('/mine', authenticate, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT r.*, c.name AS category_name, s.name AS subject_name_linked
       FROM tp_user_requests r
       LEFT JOIN tp_categories c ON c.id = r.category_id
       LEFT JOIN tp_subjects s ON s.id = r.subject_id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, requests: rows });
  } catch (e) { next(e); }
});

// Admin: list all requests
router.get('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { status, type, page = 1, limit = 30 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const where = [];
    const params = [];

    if (status) { where.push('r.status = ?'); params.push(status); }
    if (type) { where.push('r.type = ?'); params.push(type); }

    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const [rows] = await pool.execute(
      `SELECT r.*, u.name AS user_name, u.mobile AS user_mobile,
              c.name AS category_name, s.name AS subject_name_linked
       FROM tp_user_requests r
       JOIN tp_users u ON u.id = r.user_id
       LEFT JOIN tp_categories c ON c.id = r.category_id
       LEFT JOIN tp_subjects s ON s.id = r.subject_id
       ${whereClause}
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    const [[{ total }]] = await pool.execute(
      `SELECT COUNT(*) AS total FROM tp_user_requests r ${whereClause}`,
      params
    );

    res.json({ success: true, requests: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (e) { next(e); }
});

// Admin: update request status / add note
router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { status, admin_note } = req.body;
    const validStatuses = ['pending', 'acknowledged', 'done', 'rejected'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    await pool.execute(
      `UPDATE tp_user_requests SET
         status = COALESCE(?, status),
         admin_note = COALESCE(?, admin_note)
       WHERE id = ?`,
      [status || null, admin_note !== undefined ? admin_note : null, req.params.id]
    );

    const [[req_row]] = await pool.execute('SELECT * FROM tp_user_requests WHERE id = ?', [req.params.id]);
    res.json({ success: true, request: req_row });
  } catch (e) { next(e); }
});

module.exports = router;
