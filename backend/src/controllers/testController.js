const testService = require('../services/testService');
const db = require('../config/database');
const { setActiveTest, getActiveTest, deleteActiveTest } = require('../config/redis');

// POST /api/tests/create
const createTest = async (req, res, next) => {
  try {
    const { categoryId, subjectId, numQuestions = 10, timeLimitMinutes = 30 } = req.body;
    const userId = req.user.id;

    if (numQuestions < 5 || numQuestions > 100) {
      return res.status(400).json({ success: false, message: 'Questions must be between 5 and 100' });
    }
    if (timeLimitMinutes < 5 || timeLimitMinutes > 180) {
      return res.status(400).json({ success: false, message: 'Time limit must be between 5 and 180 minutes' });
    }

    // Always check DB for genuinely active tests (in-memory cache can be cold after restart)
    const { rows: dbActiveRows } = await db.query(
      "SELECT id FROM tp_tests WHERE user_id = ? AND status = 'active'",
      [userId]
    );
    if (dbActiveRows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'You have an active test in progress',
        activeTestId: dbActiveRows[0].id,
      });
    }
    // Clear any stale in-memory record
    deleteActiveTest(userId);

    const test = await testService.createTest({
      userId,
      categoryId: categoryId || req.user.category_id,
      subjectId,
      numQuestions,
      timeLimitMinutes,
    });

    res.status(201).json({ success: true, test });
  } catch (err) {
    next(err);
  }
};

// POST /api/tests/:testId/start
const startTest = async (req, res, next) => {
  try {
    const { testId } = req.params;
    const userId = req.user.id;

    const test = await testService.startTest(testId, userId);
    setActiveTest(userId, { testId, startedAt: test.started_at }, test.time_limit_minutes * 60 + 60);

    const { rows: questions } = await db.query(`
      SELECT tq.question_order, tq.question_id,
             q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, q.difficulty
      FROM tp_test_questions tq
      JOIN tp_questions q ON q.id = tq.question_id
      WHERE tq.test_id = ?
      ORDER BY tq.question_order
    `, [testId]);

    res.json({
      success: true,
      test: {
        id: test.id,
        title: test.title,
        totalQuestions: test.total_questions,
        timeLimitMinutes: test.time_limit_minutes,
        startedAt: test.started_at,
        expiresAt: test.expires_at,
        questions,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/tests/:testId/submit
const submitTest = async (req, res, next) => {
  try {
    const { testId } = req.params;
    const { answers } = req.body;
    const userId = req.user.id;

    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ success: false, message: 'Answers object required' });
    }

    const result = await testService.submitTest(testId, userId, answers);
    deleteActiveTest(userId);
    res.json({ success: true, result });
  } catch (err) {
    next(err);
  }
};

// GET /api/tests/:testId/result
const getResult = async (req, res, next) => {
  try {
    const { testId } = req.params;
    const result = await testService.getTestResult(testId, req.user.id);
    res.json({ success: true, result });
  } catch (err) {
    next(err);
  }
};

// GET /api/tests
const getUserTests = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [req.user.id];
    let statusClause = '';
    if (status) { statusClause = 'AND t.status = ?'; params.push(status); }

    const { rows: tests } = await db.query(`
      SELECT t.id, t.title, t.status, t.total_questions, t.time_limit_minutes,
             t.started_at, t.submitted_at, t.created_at,
             r.score, r.correct, r.incorrect, r.time_taken_seconds,
             c.name as category_name
      FROM tp_tests t
      LEFT JOIN tp_test_results r ON r.test_id = t.id
      LEFT JOIN tp_categories c ON c.id = t.category_id
      WHERE t.user_id = ? ${statusClause}
      ORDER BY t.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    const { rows: countRows } = await db.query(
      `SELECT COUNT(*) as total FROM tp_tests t WHERE t.user_id = ? ${statusClause}`,
      [req.user.id, ...(status ? [status] : [])]
    );
    const total = countRows[0].total;

    res.json({
      success: true,
      tests,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/tests/active
const getActiveTestStatus = async (req, res, next) => {
  try {
    const activeTest = getActiveTest(req.user.id);
    res.json({ success: true, activeTest });
  } catch (err) {
    next(err);
  }
};

module.exports = { createTest, startTest, submitTest, getResult, getUserTests, getActiveTestStatus };
