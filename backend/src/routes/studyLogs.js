'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const studyLogService = require('../services/studyLogService');

const router = express.Router();

router.post('/', authenticate, async (req, res, next) => {
  try {
    const { topic, subject, subject_id, category_id, study_date, notes, time_spent_minutes, group_id } = req.body;
    if (!topic?.trim()) return res.status(400).json({ success: false, message: 'Topic is required' });
    const log = await studyLogService.createLog(req.user.id, {
      topic: topic.trim(), subject, subject_id, category_id, study_date, notes, time_spent_minutes, group_id,
    });
    res.json({ success: true, log });
  } catch (e) { next(e); }
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 30, 100);
    const offset = parseInt(req.query.offset) || 0;
    const logs = await studyLogService.getUserLogs(req.user.id, limit, offset);
    res.json({ success: true, logs });
  } catch (e) { next(e); }
});

router.get('/:logId', authenticate, async (req, res, next) => {
  try {
    const log = await studyLogService.getLogById(parseInt(req.params.logId), req.user.id);
    if (!log) return res.status(404).json({ success: false, message: 'Log not found' });
    res.json({ success: true, log });
  } catch (e) { next(e); }
});

module.exports = router;
