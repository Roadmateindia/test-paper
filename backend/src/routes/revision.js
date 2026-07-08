'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const revisionService = require('../services/revisionService');
const gamification = require('../services/gamificationService');
const { runDailyRevisionCheck } = require('../cron');

const router = express.Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const data = await revisionService.getPendingRevisions(req.user.id);
    res.json({ success: true, ...data });
  } catch (e) { next(e); }
});

router.get('/completed', authenticate, async (req, res, next) => {
  try {
    const completed = await revisionService.getCompletedRevisions(req.user.id);
    res.json({ success: true, completed });
  } catch (e) { next(e); }
});

router.post('/:revisionId/complete', authenticate, async (req, res, next) => {
  try {
    await revisionService.markCompleted(parseInt(req.params.revisionId), req.user.id);
    await gamification.awardXP(req.user.id, 25);
    res.json({ success: true });
  } catch (e) { next(e); }
});

// Start a revision attempt — creates a self-assignment if needed and returns assignment_id + paper_id
router.post('/:revisionId/start', authenticate, async (req, res, next) => {
  try {
    const { pool } = require('../config/database');
    const revisionId = parseInt(req.params.revisionId);

    const [revs] = await pool.execute(
      `SELECT * FROM tp_revision_schedules WHERE id = ? AND user_id = ?`,
      [revisionId, req.user.id]
    );
    if (revs.length === 0) return res.status(404).json({ success: false, message: 'Revision not found' });
    const rev = revs[0];
    if (!rev.peer_paper_id) return res.status(400).json({ success: false, message: 'No paper linked to this revision' });

    // Find or create a self-assignment
    const [existing] = await pool.execute(
      `SELECT id FROM tp_peer_paper_assignments WHERE paper_id = ? AND assigned_to = ? AND assigned_by = ?`,
      [rev.peer_paper_id, req.user.id, req.user.id]
    );

    let assignmentId;
    if (existing.length > 0) {
      assignmentId = existing[0].id;
      // Reset status so they can solve again for revision
      await pool.execute(
        `UPDATE tp_peer_paper_assignments SET status = 'pending' WHERE id = ?`,
        [assignmentId]
      );
      // Remove old attempt
      const [oldAttempt] = await pool.execute(
        `SELECT id FROM tp_peer_paper_attempts WHERE assignment_id = ?`,
        [assignmentId]
      );
      if (oldAttempt.length > 0) {
        await pool.execute(`DELETE FROM tp_peer_paper_answers WHERE attempt_id = ?`, [oldAttempt[0].id]);
        await pool.execute(`DELETE FROM tp_peer_paper_attempts WHERE id = ?`, [oldAttempt[0].id]);
      }
    } else {
      const [result] = await pool.execute(
        `INSERT INTO tp_peer_paper_assignments (paper_id, assigned_to, assigned_by, status)
         VALUES (?, ?, ?, 'pending')`,
        [rev.peer_paper_id, req.user.id, req.user.id]
      );
      assignmentId = result.insertId;
    }

    res.json({ success: true, assignment_id: assignmentId, paper_id: rev.peer_paper_id });
  } catch (e) { next(e); }
});

// Manual trigger — processes all due revisions immediately.
// Returns how many were notified and what the current test mode is.
router.post('/trigger', authenticate, async (req, res, next) => {
  try {
    const result = await runDailyRevisionCheck();
    const delayMinutes = parseInt(process.env.REVISION_DELAY_MINUTES || '0');
    res.json({
      success: true,
      ...result,
      mode: delayMinutes > 0
        ? `test — 1 day = ${delayMinutes} minute(s)`
        : 'normal — real 7 / 30 / 90-day schedule',
    });
  } catch (e) { next(e); }
});

// Current test-mode config — useful for the UI to show timing info
router.get('/config', authenticate, (req, res) => {
  const delayMinutes = parseInt(process.env.REVISION_DELAY_MINUTES || '0');
  res.json({
    success: true,
    test_mode: delayMinutes > 0,
    delay_minutes: delayMinutes,
    schedule: delayMinutes > 0
      ? { '7day': `${7 * delayMinutes} min`, '30day': `${30 * delayMinutes} min`, '90day': `${90 * delayMinutes} min` }
      : { '7day': '7 days', '30day': '30 days', '90day': '90 days' },
  });
});

module.exports = router;
