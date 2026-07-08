const express = require('express');
const rateLimit = require('express-rate-limit');
const { authenticate, requireProfileComplete, requireSubscription } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');

// Controllers
const authController = require('../controllers/authController');
const userController = require('../controllers/userController');
const testController = require('../controllers/testController');
const categoryController = require('../controllers/categoryController');
const adminController = require('../controllers/adminController');

const router = express.Router();

// Rate limiters
const otpLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 5, message: { success: false, message: 'Too many OTP requests' } });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });

// ============================================================
// AUTH ROUTES
// ============================================================
router.post('/auth/send-otp', otpLimiter, authController.sendOTP);
router.post('/auth/verify-otp', authLimiter, authController.verifyOTPAndLogin);
router.post('/auth/refresh', authController.refreshToken);
router.post('/auth/logout', authenticate, authController.logout);

// ============================================================
// USER ROUTES
// ============================================================
router.get('/user/profile', authenticate, userController.getProfile);
router.put('/user/profile', authenticate, userController.updateProfile);
router.get('/user/stats', authenticate, userController.getUserStats);

// ============================================================
// CATEGORY / COURSE ROUTES
// ============================================================
router.get('/categories', categoryController.getCategories);
router.get('/categories/:categoryId/subjects', categoryController.getSubjects);
router.get('/institutes', categoryController.getInstitutes);

// ============================================================
// TEST ROUTES (profile must be complete)
// ============================================================
router.post('/tests/create', authenticate, requireProfileComplete, requireSubscription, testController.createTest);
router.get('/tests/active', authenticate, requireSubscription, testController.getActiveTestStatus);
router.get('/tests', authenticate, requireSubscription, testController.getUserTests);
router.post('/tests/:testId/start', authenticate, requireSubscription, testController.startTest);
router.post('/tests/:testId/submit', authenticate, requireSubscription, testController.submitTest);
router.get('/tests/:testId/result', authenticate, testController.getResult);

// ============================================================
// ADMIN ROUTES (admin only)
// ============================================================
router.get('/admin/dashboard', authenticate, requireAdmin, adminController.getDashboardStats);

router.get('/admin/questions', authenticate, requireAdmin, adminController.getQuestions);
router.post('/admin/questions', authenticate, requireAdmin, adminController.createQuestion);
router.put('/admin/questions/:id', authenticate, requireAdmin, adminController.updateQuestion);
router.delete('/admin/questions/:id', authenticate, requireAdmin, adminController.deleteQuestion);

router.get('/admin/categories', authenticate, requireAdmin, adminController.getCategories);
router.post('/admin/categories', authenticate, requireAdmin, adminController.createCategory);
router.put('/admin/categories/:id', authenticate, requireAdmin, adminController.updateCategory);

router.get('/admin/subjects', authenticate, requireAdmin, adminController.getSubjects);
router.post('/admin/subjects', authenticate, requireAdmin, adminController.createSubject);
router.put('/admin/subjects/:id', authenticate, requireAdmin, adminController.updateSubject);

router.get('/admin/institutes', authenticate, requireAdmin, adminController.getInstitutes);
router.post('/admin/institutes', authenticate, requireAdmin, adminController.createInstitute);
router.put('/admin/institutes/:id', authenticate, requireAdmin, adminController.updateInstitute);

router.get('/admin/users', authenticate, requireAdmin, adminController.getUsers);
router.put('/admin/users/:id', authenticate, requireAdmin, adminController.updateUser);

router.get('/admin/tests', authenticate, requireAdmin, adminController.getTests);

router.post('/admin/notify/broadcast', authenticate, requireAdmin, adminController.broadcastNotification);
router.get('/admin/notify/broadcasts', authenticate, requireAdmin, adminController.getRecentBroadcasts);

// ============================================================
// BULK QUESTION UPLOAD (admin only)
// ============================================================
const bulkSvc = require('../services/bulkUploadService');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

router.get('/admin/questions/bulk-template', authenticate, requireAdmin, (req, res) => {
  // Columns: question_text, option_a, option_b, option_c, option_d, correct_option (A/B/C/D), explanation, difficulty (easy/medium/hard), subject
  const rows = [
    ['question_text', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_option', 'explanation', 'difficulty', 'subject'],
    ['Who was the first President of India?', 'Jawaharlal Nehru', 'Dr. Rajendra Prasad', 'Sardar Patel', 'B.R. Ambedkar', 'B', 'Dr. Rajendra Prasad was the first President of India (1950–1962).', 'easy', 'Indian Polity'],
    ['Which article of the Indian Constitution abolishes untouchability?', 'Article 14', 'Article 15', 'Article 17', 'Article 21', 'C', 'Article 17 abolishes untouchability and forbids its practice in any form.', 'medium', 'Indian Polity'],
    ['The Preamble of the Indian Constitution was amended by which amendment?', '24th Amendment', '42nd Amendment', '44th Amendment', '52nd Amendment', 'B', 'The 42nd Amendment (1976) added the words Socialist Secular and Integrity to the Preamble.', 'medium', 'Indian Polity'],
    ['Which gland in the human body is known as the master gland?', 'Thyroid', 'Adrenal', 'Pancreas', 'Pituitary', 'D', 'The pituitary gland controls other endocrine glands and is hence called the master gland.', 'easy', 'Biology'],
    ['The powerhouse of the cell is:', 'Nucleus', 'Ribosome', 'Mitochondria', 'Golgi body', 'C', 'Mitochondria produce ATP through cellular respiration and are called the powerhouse of the cell.', 'easy', 'Biology'],
    ['Which of the following is NOT a symptom of diabetes mellitus?', 'Polyuria', 'Polydipsia', 'Bradycardia', 'Polyphagia', 'C', 'Bradycardia (slow heart rate) is not a symptom of diabetes. The classic triad is polyuria polydipsia and polyphagia.', 'hard', 'Biology'],
    ['The SI unit of electric current is:', 'Volt', 'Ohm', 'Ampere', 'Watt', 'C', 'The ampere (A) is the SI base unit of electric current defined by the flow of elementary charges per second.', 'easy', 'Physics'],
    ['Ohm\'s law states that V is proportional to I when which quantity remains constant?', 'Power', 'Resistance', 'Charge', 'Frequency', 'B', 'Ohm\'s law: V = IR. Resistance R must remain constant (i.e. temperature and physical state unchanged).', 'medium', 'Physics'],
    ['Which of the following has the highest electronegativity?', 'Oxygen', 'Nitrogen', 'Fluorine', 'Chlorine', 'C', 'Fluorine has the highest electronegativity (3.98 on the Pauling scale) of all elements.', 'medium', 'Chemistry'],
    ['The pH of pure water at 25°C is:', '0', '7', '14', '6.5', 'B', 'Pure water at 25°C has equal concentrations of H+ and OH– giving a neutral pH of 7.', 'easy', 'Chemistry'],
    ['Rajasthan was formed on which date?', '26 January 1950', '1 November 1956', '15 August 1947', '30 March 1949', 'D', 'Rajasthan was fully unified and formed on 30 March 1949 when Jodhpur Jaipur Jaisalmer and Bikaner merged.', 'medium', 'Rajasthan GK'],
    ['Which river is known as the lifeline of Rajasthan?', 'Chambal', 'Luni', 'Banas', 'Indira Gandhi Canal', 'D', 'The Indira Gandhi Canal (formerly Rajasthan Canal) is the lifeline of Rajasthan bringing water to the Thar Desert.', 'easy', 'Rajasthan GK'],
  ];

  const escapeCSV = (val) => {
    const s = String(val);
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map(r => r.map(escapeCSV).join(',')).join('\r\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="question_template.csv"');
  res.send('﻿' + csv); // BOM for Excel compatibility
});

router.post('/admin/questions/bulk-upload', authenticate, requireAdmin, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'CSV file required' });
    const csvText = req.file.buffer.toString('utf8');
    const result = await bulkSvc.createUploadLog(req.user.id, req.file.originalname, csvText);
    res.json({ success: true, ...result });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.get('/admin/bulk-uploads', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const logs = await bulkSvc.getUploadLogs();
    res.json({ success: true, logs });
  } catch (e) { next(e); }
});

router.get('/admin/bulk-uploads/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const log = await bulkSvc.getUploadLogById(req.params.id);
    res.json({ success: true, log });
  } catch (e) { next(e); }
});

router.post('/admin/bulk-uploads/:id/approve', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const { category_id, subject_id } = req.body;
    if (!category_id || !subject_id) return res.status(400).json({ success: false, message: 'category_id and subject_id required' });
    const result = await bulkSvc.approveUpload(req.params.id, req.user.id, category_id, subject_id);
    res.json({ success: true, ...result });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

router.post('/admin/bulk-uploads/:id/reject', authenticate, requireAdmin, async (req, res, next) => {
  try {
    await bulkSvc.rejectUpload(req.params.id, req.user.id, req.body.reason);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

// Health check
router.get('/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

module.exports = router;
