'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const groupService = require('../services/groupService');

const router = express.Router();

router.post('/', authenticate, async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'Group name is required' });
    const group = await groupService.createGroup(req.user.id, name.trim(), description?.trim());
    res.json({ success: true, group });
  } catch (e) { next(e); }
});

router.post('/join', authenticate, async (req, res, next) => {
  try {
    const { invite_code } = req.body;
    if (!invite_code?.trim()) return res.status(400).json({ success: false, message: 'Invite code is required' });
    const group = await groupService.joinGroup(req.user.id, invite_code.trim());
    res.json({ success: true, group });
  } catch (e) {
    if (e.message.includes('Invalid') || e.message.includes('already')) {
      return res.status(400).json({ success: false, message: e.message });
    }
    next(e);
  }
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const groups = await groupService.getUserGroups(req.user.id);
    res.json({ success: true, groups });
  } catch (e) { next(e); }
});

router.get('/:groupId', authenticate, async (req, res, next) => {
  try {
    const group = await groupService.getGroupDetails(parseInt(req.params.groupId), req.user.id);
    res.json({ success: true, group });
  } catch (e) {
    if (e.message.includes('Not a member') || e.message.includes('not found')) {
      return res.status(403).json({ success: false, message: e.message });
    }
    next(e);
  }
});

// Update group name/description — admin only
router.put('/:groupId', authenticate, async (req, res, next) => {
  try {
    const groupId = parseInt(req.params.groupId);
    const { name, description } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'Group name is required' });

    // Check admin role
    const { pool } = require('../config/database');
    const [members] = await pool.execute(
      `SELECT role FROM tp_group_members WHERE group_id = ? AND user_id = ?`,
      [groupId, req.user.id]
    );
    if (!members.length || members[0].role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only admins can edit group details' });
    }

    await pool.execute(
      `UPDATE tp_study_groups SET name = ?, description = ? WHERE id = ?`,
      [name.trim(), description?.trim() || null, groupId]
    );
    res.json({ success: true, message: 'Group updated' });
  } catch (e) { next(e); }
});

module.exports = router;
