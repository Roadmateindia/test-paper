'use strict';
const express = require('express');
const { authenticate } = require('../middleware/auth');
const notesService = require('../services/notesService');

const router = express.Router();

// Get notes for a group
router.get('/groups/:groupId', authenticate, async (req, res, next) => {
  try {
    const notes = await notesService.getGroupNotes(parseInt(req.params.groupId));
    res.json({ success: true, notes });
  } catch (e) { next(e); }
});

// Create a note for a group
router.post('/groups/:groupId', authenticate, async (req, res, next) => {
  try {
    const { title, content, image_data } = req.body;
    if (!title?.trim()) return res.status(400).json({ success: false, message: 'Title is required' });
    const note = await notesService.createNote(
      parseInt(req.params.groupId), req.user.id, title.trim(), content, image_data
    );
    res.json({ success: true, note });
  } catch (e) { next(e); }
});

module.exports = router;
