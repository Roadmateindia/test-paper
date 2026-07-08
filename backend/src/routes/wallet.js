'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');
const walletSvc = require('../services/walletService');

const router = express.Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const data = await walletSvc.getWallet(req.user.id);
    res.json({ success: true, ...data });
  } catch (e) { next(e); }
});

router.post('/withdraw', authenticate, async (req, res, next) => {
  try {
    const { amount, upi_id } = req.body;
    if (!amount || !upi_id) return res.status(400).json({ success: false, message: 'amount and upi_id required' });
    const id = await walletSvc.requestWithdrawal(req.user.id, parseFloat(amount), upi_id);
    res.json({ success: true, withdrawal_id: id });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

// Admin
router.post('/admin/credit', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { userId, amount, description } = req.body;
    if (!userId || !amount) return res.status(400).json({ success: false, message: 'userId and amount required' });
    const newBalance = await walletSvc.adminCreditWallet(userId, parseFloat(amount), description);
    res.json({ success: true, new_balance: newBalance });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.get('/admin/user/:userId', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const data = await walletSvc.getWallet(req.params.userId);
    res.json({ success: true, ...data });
  } catch (e) { next(e); }
});

router.get('/admin/withdrawals', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const withdrawals = await walletSvc.listWithdrawals({ status: req.query.status, page: req.query.page });
    res.json({ success: true, withdrawals });
  } catch (e) { next(e); }
});

router.post('/admin/withdrawals/:id/process', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { approved, note } = req.body;
    await walletSvc.processWithdrawal(req.params.id, req.user.id, approved, note);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

module.exports = router;
