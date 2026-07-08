'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const { pool } = require('../config/database');
const peerPaperService = require('../services/peerPaperService');
const groupService = require('../services/groupService');

const router = express.Router();

// Create paper
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { group_id, study_log_id, title, topic, questions } = req.body;
    if (!group_id) return res.status(400).json({ success: false, message: 'group_id is required' });
    if (!title?.trim()) return res.status(400).json({ success: false, message: 'Title is required' });
    if (!topic?.trim()) return res.status(400).json({ success: false, message: 'Topic is required' });
    if (!questions?.length) return res.status(400).json({ success: false, message: 'At least 1 question required' });

    // Verify membership
    const membership = await groupService.checkMembership(group_id, req.user.id);
    if (!membership) return res.status(403).json({ success: false, message: 'Not a member of this group' });

    const paper = await peerPaperService.createPaper(req.user.id, { group_id, study_log_id, title, topic, questions });
    res.json({ success: true, paper });
  } catch (e) { next(e); }
});

// Get assigned papers
router.get('/assigned', authenticate, async (req, res, next) => {
  try {
    const papers = await peerPaperService.getAssignedPapers(req.user.id);
    res.json({ success: true, papers });
  } catch (e) { next(e); }
});

// Get created papers
router.get('/created', authenticate, async (req, res, next) => {
  try {
    const papers = await peerPaperService.getCreatedPapers(req.user.id);
    res.json({ success: true, papers });
  } catch (e) { next(e); }
});

// Get paper by ID
router.get('/:paperId', authenticate, async (req, res, next) => {
  try {
    const paper = await peerPaperService.getPaperById(parseInt(req.params.paperId));
    if (!paper) return res.status(404).json({ success: false, message: 'Paper not found' });
    res.json({ success: true, paper });
  } catch (e) { next(e); }
});

// Start attempt
router.post('/assignments/:assignmentId/start', authenticate, async (req, res, next) => {
  try {
    const result = await peerPaperService.startAttempt(
      parseInt(req.params.assignmentId), req.user.id
    );
    res.json({ success: true, ...result });
  } catch (e) {
    if (e.message === 'Already submitted' || e.message === 'Assignment not found') {
      return res.status(400).json({ success: false, message: e.message });
    }
    next(e);
  }
});

// Submit attempt
router.post('/attempts/:attemptId/submit', authenticate, async (req, res, next) => {
  try {
    const { answers } = req.body;
    if (!Array.isArray(answers)) return res.status(400).json({ success: false, message: 'answers array required' });
    const result = await peerPaperService.submitAttempt(
      parseInt(req.params.attemptId), req.user.id, answers
    );
    res.json({ success: true, result });
  } catch (e) {
    if (e.message === 'Already submitted' || e.message === 'Attempt not found') {
      return res.status(400).json({ success: false, message: e.message });
    }
    next(e);
  }
});

// Save/update user's own explanation for a question during solving
router.put('/attempts/:attemptId/questions/:questionId/explanation', authenticate, async (req, res, next) => {
  try {
    const { explanation } = req.body;
    if (!explanation?.trim()) {
      return res.status(400).json({ success: false, message: 'explanation is required' });
    }
    const attemptId = parseInt(req.params.attemptId);
    const questionId = parseInt(req.params.questionId);

    // Verify this attempt belongs to the requesting user and is not yet submitted
    const [attempts] = await pool.execute(
      `SELECT id FROM tp_peer_paper_attempts WHERE id = ? AND user_id = ? AND submitted_at IS NULL`,
      [attemptId, req.user.id]
    );
    if (attempts.length === 0) {
      return res.status(404).json({ success: false, message: 'Active attempt not found' });
    }

    await pool.execute(
      `INSERT INTO tp_peer_paper_answer_explanations (attempt_id, question_id, user_explanation)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE user_explanation = VALUES(user_explanation), updated_at = NOW()`,
      [attemptId, questionId, explanation.trim()]
    );

    res.json({ success: true });
  } catch (e) { next(e); }
});

// Get attempt result
router.get('/attempts/:attemptId/result', authenticate, async (req, res, next) => {
  try {
    const result = await peerPaperService.getAttemptResult(
      parseInt(req.params.attemptId), req.user.id
    );
    if (!result) return res.status(404).json({ success: false, message: 'Result not found' });
    res.json({ success: true, result });
  } catch (e) { next(e); }
});

module.exports = router;
