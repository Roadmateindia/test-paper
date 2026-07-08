'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const disputeService = require('../services/disputeService');
const { pool } = require('../config/database');

const router = express.Router();

// Raise a dispute on a question
router.post('/questions/:questionId', authenticate, async (req, res, next) => {
  try {
    const { user_answer, explanation } = req.body;
    if (!user_answer) return res.status(400).json({ success: false, message: 'user_answer required' });
    const result = await disputeService.createDispute(
      parseInt(req.params.questionId), req.user.id, user_answer, explanation
    );
    res.json({ success: true, dispute: result });
  } catch (e) { next(e); }
});

// Get all disputes for a paper
router.get('/papers/:paperId', authenticate, async (req, res, next) => {
  try {
    const disputes = await disputeService.getQuestionDisputes(parseInt(req.params.paperId));
    res.json({ success: true, disputes });
  } catch (e) { next(e); }
});

// Resolve a dispute — paper creator only
router.put('/:disputeId', authenticate, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'status must be accepted or rejected' });
    }
    // Verify paper creator
    const [rows] = await pool.execute(
      `SELECT p.created_by FROM tp_peer_paper_disputes d
       JOIN tp_peer_paper_questions q ON q.id = d.question_id
       JOIN tp_peer_papers p ON p.id = q.paper_id
       WHERE d.id = ?`,
      [parseInt(req.params.disputeId)]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Dispute not found' });
    if (rows[0].created_by !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the paper creator can resolve disputes' });
    }
    const result = await disputeService.resolveDispute(parseInt(req.params.disputeId), req.user.id, status);
    res.json(result);
  } catch (e) { next(e); }
});

module.exports = router;
