'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const chatService = require('../services/chatService');

const router = express.Router();

// Get group messages (poll new ones with ?after=<id>)
router.get('/group/:groupId', authenticate, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const afterId = parseInt(req.query.after) || 0;
    const messages = await chatService.getGroupMessages(groupId, 50, afterId);
    res.json({ success: true, messages });
  } catch (e) { next(e); }
});

// Send group message
router.post('/group/:groupId', authenticate, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const { message } = req.body;
    if (!message?.trim()) return res.status(400).json({ success: false, message: 'Message required' });
    const msg = await chatService.sendGroupMessage(groupId, req.user.id, message.trim());
    res.json({ success: true, message: msg });
  } catch (e) { next(e); }
});

// Get DM conversation with another user
router.get('/dm/:userId', authenticate, async (req, res, next) => {
  try {
    const afterId = parseInt(req.query.after) || 0;
    const messages = await chatService.getDirectMessages(req.user.id, req.params.userId, 50, afterId);
    res.json({ success: true, messages });
  } catch (e) { next(e); }
});

// Send DM to another user
router.post('/dm/:userId', authenticate, async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message?.trim()) return res.status(400).json({ success: false, message: 'Message required' });
    const msg = await chatService.sendDirectMessage(req.user.id, req.params.userId, message.trim());
    res.json({ success: true, message: msg });
  } catch (e) { next(e); }
});

module.exports = router;
