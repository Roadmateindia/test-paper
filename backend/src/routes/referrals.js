'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');
const svc = require('../services/referralService');

const router = express.Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const stats = await svc.getReferralStats(req.user.id);
    res.json({ success: true, ...stats });
  } catch (e) { next(e); }
});

router.get('/live', authenticate, async (req, res, next) => {
  try {
    const data = await svc.getLiveUsers();
    res.json({ success: true, ...data });
  } catch (e) { next(e); }
});

router.get('/admin/stats', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const data = await svc.adminGetReferralStats();
    res.json({ success: true, ...data });
  } catch (e) { next(e); }
});

module.exports = router;
