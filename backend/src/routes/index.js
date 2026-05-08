const express = require('express');
const rateLimit = require('express-rate-limit');
const { authenticate, requireProfileComplete } = require('../middleware/auth');
const { requireAnyAdmin, requireSuperAdmin } = require('../middleware/admin');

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
router.post('/tests/create', authenticate, requireProfileComplete, testController.createTest);
router.get('/tests/active', authenticate, testController.getActiveTestStatus);
router.get('/tests', authenticate, testController.getUserTests);
router.post('/tests/:testId/start', authenticate, testController.startTest);
router.post('/tests/:testId/submit', authenticate, testController.submitTest);
router.get('/tests/:testId/result', authenticate, testController.getResult);

// ============================================================
// ADMIN ROUTES
// ============================================================

// Dashboard — any admin
router.get('/admin/dashboard', authenticate, requireAnyAdmin, adminController.getDashboardStats);

// Questions — super_admin only
router.get('/admin/questions', authenticate, requireSuperAdmin, adminController.getQuestions);
router.post('/admin/questions', authenticate, requireSuperAdmin, adminController.createQuestion);
router.put('/admin/questions/:id', authenticate, requireSuperAdmin, adminController.updateQuestion);
router.delete('/admin/questions/:id', authenticate, requireSuperAdmin, adminController.deleteQuestion);

// Categories & Subjects — super_admin only
router.get('/admin/categories', authenticate, requireSuperAdmin, adminController.getCategories);
router.post('/admin/categories', authenticate, requireSuperAdmin, adminController.createCategory);
router.put('/admin/categories/:id', authenticate, requireSuperAdmin, adminController.updateCategory);

router.get('/admin/subjects', authenticate, requireSuperAdmin, adminController.getSubjects);
router.post('/admin/subjects', authenticate, requireSuperAdmin, adminController.createSubject);
router.put('/admin/subjects/:id', authenticate, requireSuperAdmin, adminController.updateSubject);

// Institutes — super_admin only
router.get('/admin/institutes', authenticate, requireSuperAdmin, adminController.getInstitutes);
router.post('/admin/institutes', authenticate, requireSuperAdmin, adminController.createInstitute);
router.put('/admin/institutes/:id', authenticate, requireSuperAdmin, adminController.updateInstitute);

// Users — any admin (institute_admin sees own institute only)
router.get('/admin/users', authenticate, requireAnyAdmin, adminController.getUsers);
router.post('/admin/users', authenticate, requireAnyAdmin, adminController.createUser);
router.put('/admin/users/:id', authenticate, requireAnyAdmin, adminController.updateUser);

// Tests — any admin (institute_admin sees own institute only)
router.get('/admin/tests', authenticate, requireAnyAdmin, adminController.getTests);

// Health check
router.get('/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

module.exports = router;
