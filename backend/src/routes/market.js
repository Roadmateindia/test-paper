'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');
const svc = require('../services/marketService');

const router = express.Router();

// Browse published papers (any logged-in user)
router.get('/papers', authenticate, async (req, res, next) => {
  try {
    const data = await svc.listPapers({ page: req.query.page, limit: req.query.limit, search: req.query.search });
    res.json({ success: true, ...data });
  } catch (e) { next(e); }
});

router.get('/papers/mine', authenticate, async (req, res, next) => {
  try {
    const papers = await svc.getMyPapers(req.user.id);
    res.json({ success: true, papers });
  } catch (e) { next(e); }
});

router.get('/papers/purchased', authenticate, async (req, res, next) => {
  try {
    const papers = await svc.getPurchasedPapers(req.user.id);
    res.json({ success: true, papers });
  } catch (e) { next(e); }
});

router.get('/papers/:id', authenticate, async (req, res, next) => {
  try {
    const paper = await svc.getPaperById(req.params.id, req.user.id);
    res.json({ success: true, paper });
  } catch (e) { next(e); }
});

router.post('/papers', authenticate, async (req, res, next) => {
  try {
    const { title, description, subject, price } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'Title required' });
    const id = await svc.createPaper(req.user.id, { title, description, subject, price });
    res.json({ success: true, id });
  } catch (e) { next(e); }
});

router.put('/papers/:id', authenticate, async (req, res, next) => {
  try {
    await svc.updatePaper(req.params.id, req.user.id, req.body);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.post('/papers/:id/questions', authenticate, async (req, res, next) => {
  try {
    const { question_text, option_a, option_b, option_c, option_d, correct_option, explanation } = req.body;
    if (!question_text || !option_a || !option_b || !correct_option) {
      return res.status(400).json({ success: false, message: 'question_text, option_a, option_b, correct_option required' });
    }
    await svc.addQuestion(req.params.id, req.user.id, req.body);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.delete('/papers/:id/questions/:qid', authenticate, async (req, res, next) => {
  try {
    await svc.deleteQuestion(req.params.qid, req.params.id, req.user.id);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.post('/papers/:id/publish', authenticate, async (req, res, next) => {
  try {
    await svc.publishPaper(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.post('/papers/:id/buy', authenticate, async (req, res, next) => {
  try {
    await svc.buyPaper(req.user.id, req.params.id);
    res.json({ success: true, message: 'Paper purchased successfully!' });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.get('/papers/:id/solve', authenticate, async (req, res, next) => {
  try {
    const data = await svc.getQuestionsForSolve(req.params.id, req.user.id);
    res.json({ success: true, ...data });
  } catch (e) {
    res.status(403).json({ success: false, message: e.message });
  }
});

router.get('/papers/:id/review', authenticate, async (req, res, next) => {
  try {
    const data = await svc.getQuestionsWithAnswers(req.params.id, req.user.id);
    res.json({ success: true, ...data });
  } catch (e) {
    res.status(403).json({ success: false, message: e.message });
  }
});

router.post('/papers/:id/submit', authenticate, async (req, res, next) => {
  try {
    const { answers } = req.body;
    if (!answers) return res.status(400).json({ success: false, message: 'answers required' });
    const result = await svc.submitAttempt(req.user.id, req.params.id, answers);
    res.json({ success: true, ...result });
  } catch (e) { next(e); }
});

// Admin
router.get('/admin/papers/:id/questions', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const data = await svc.adminGetPaperQuestions(req.params.id);
    res.json({ success: true, ...data });
  } catch (e) { res.status(404).json({ success: false, message: e.message }); }
});

router.get('/admin/papers', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const data = await svc.adminListPapers({ page: req.query.page, limit: req.query.limit, status: req.query.status });
    res.json({ success: true, ...data });
  } catch (e) { next(e); }
});

router.post('/admin/papers/:id/approve', authenticate, requireAdmin, async (req, res, next) => {
  try {
    await svc.adminApprovePaper(req.params.id);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.post('/admin/papers/:id/reject', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { note } = req.body;
    await svc.adminRejectPaper(req.params.id, note);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

module.exports = router;
