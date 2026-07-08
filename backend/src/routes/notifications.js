'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const notifService = require('../services/notificationService');
const gamification = require('../services/gamificationService');

const router = express.Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const notifications = await notifService.getForUser(req.user.id);
    const unread_count = await notifService.getUnreadCount(req.user.id);
    res.json({ success: true, notifications, unread_count });
  } catch (e) { next(e); }
});

router.post('/read-all', authenticate, async (req, res, next) => {
  try {
    await notifService.markAllRead(req.user.id);
    res.json({ success: true });
  } catch (e) { next(e); }
});

router.post('/:id/read', authenticate, async (req, res, next) => {
  try {
    await notifService.markRead(parseInt(req.params.id), req.user.id);
    res.json({ success: true });
  } catch (e) { next(e); }
});

// User gamification stats
router.get('/gamification', authenticate, async (req, res, next) => {
  try {
    const stats = await gamification.getGameStats(req.user.id);
    const badges = await gamification.getBadges(req.user.id);
    res.json({ success: true, stats, badges });
  } catch (e) { next(e); }
});

module.exports = router;
