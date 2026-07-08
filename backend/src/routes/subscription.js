'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');
const svc = require('../services/subscriptionService');

const router = express.Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const sub = await svc.getStatus(req.user.id);
    res.json({ success: true, subscription: sub });
  } catch (e) { next(e); }
});

router.post('/activate', authenticate, async (req, res, next) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ success: false, message: 'Promo code required' });
    await svc.activateWithPromo(req.user.id, code);
    res.json({ success: true, message: 'Subscription activated!' });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.post('/pay-with-wallet', authenticate, async (req, res, next) => {
  try {
    await svc.activateWithWallet(req.user.id);
    res.json({ success: true, message: 'Subscription activated!' });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

// Admin routes
router.get('/admin/promo-codes', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const codes = await svc.listPromoCodes();
    res.json({ success: true, codes });
  } catch (e) { next(e); }
});

router.post('/admin/promo-codes', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const code = await svc.createPromoCode(req.user.id, req.body);
    res.json({ success: true, code });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.delete('/admin/promo-codes/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    await svc.deactivatePromoCode(req.params.id);
    res.json({ success: true });
  } catch (e) { next(e); }
});

router.get('/admin/list', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const data = await svc.listSubscriptions({ page: req.query.page, limit: req.query.limit });
    res.json({ success: true, ...data });
  } catch (e) { next(e); }
});

module.exports = router;
