const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const notifService = require('../services/notificationService');

// ── Dashboard ────────────────────────────────────────────────────────────────

const getDashboardStats = async (req, res, next) => {
  try {
    const [users, questions, tests, categories] = await Promise.all([
      db.query('SELECT COUNT(*) as total, SUM(is_active) as active, SUM(profile_completed) as profiled FROM tp_users'),
      db.query('SELECT COUNT(*) as total, SUM(is_active) as active FROM tp_questions'),
      db.query(`SELECT COUNT(*) as total,
                  SUM(status='completed') as completed,
                  SUM(status='active') as active_now,
                  SUM(status='expired') as expired
                FROM tp_tests`),
      db.query('SELECT COUNT(*) as total FROM tp_categories WHERE is_active=1'),
    ]);

    const { rows: recentTests } = await db.query(`
      SELECT t.id, t.title, t.status, t.created_at,
             u.name as user_name, u.mobile,
             r.score, r.correct, r.total_questions
      FROM tp_tests t
      JOIN tp_users u ON u.id = t.user_id
      LEFT JOIN tp_test_results r ON r.test_id = t.id
      ORDER BY t.created_at DESC LIMIT 10
    `);

    res.json({
      success: true,
      stats: {
        users: users.rows[0],
        questions: questions.rows[0],
        tests: tests.rows[0],
        categories: categories.rows[0],
      },
      recentTests,
    });
  } catch (err) { next(err); }
};

// ── Questions ────────────────────────────────────────────────────────────────

const getQuestions = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, categoryId, subjectId, difficulty, search, active } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [];
    const where = [];

    if (categoryId) { where.push('q.category_id = ?'); params.push(categoryId); }
    if (subjectId) { where.push('q.subject_id = ?'); params.push(subjectId); }
    if (difficulty) { where.push('q.difficulty = ?'); params.push(difficulty); }
    if (active !== undefined) { where.push('q.is_active = ?'); params.push(active === 'true' ? 1 : 0); }
    if (search) { where.push('q.question_text LIKE ?'); params.push(`%${search}%`); }

    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const { rows: questions } = await db.query(`
      SELECT q.id, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d,
             q.correct_option, q.difficulty, q.explanation, q.is_active, q.source, q.created_at,
             c.name as category_name, s.name as subject_name
      FROM tp_questions q
      LEFT JOIN tp_categories c ON c.id = q.category_id
      LEFT JOIN tp_subjects s ON s.id = q.subject_id
      ${whereClause}
      ORDER BY q.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    const { rows: countRows } = await db.query(
      `SELECT COUNT(*) as total FROM tp_questions q ${whereClause}`, params
    );

    res.json({ success: true, questions, total: countRows[0].total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
};

const createQuestion = async (req, res, next) => {
  try {
    const { categoryId, subjectId, questionText, optionA, optionB, optionC, optionD, correctOption, explanation, difficulty, source } = req.body;
    if (!categoryId || !questionText || !optionA || !optionB || !optionC || !optionD || !correctOption) {
      return res.status(400).json({ success: false, message: 'Required fields missing' });
    }
    if (!['A','B','C','D'].includes(correctOption.toUpperCase())) {
      return res.status(400).json({ success: false, message: 'correctOption must be A, B, C, or D' });
    }
    const id = uuidv4();
    await db.query(`
      INSERT INTO tp_questions (id, category_id, subject_id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation, difficulty, source)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, categoryId, subjectId || null, questionText, optionA, optionB, optionC, optionD, correctOption.toUpperCase(), explanation || null, difficulty || 'medium', source || null]);

    const { rows } = await db.query('SELECT * FROM tp_questions WHERE id = ?', [id]);
    res.status(201).json({ success: true, question: rows[0] });
  } catch (err) { next(err); }
};

const updateQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { categoryId, subjectId, questionText, optionA, optionB, optionC, optionD, correctOption, explanation, difficulty, source, isActive } = req.body;

    await db.query(`
      UPDATE tp_questions SET
        category_id = COALESCE(?, category_id),
        subject_id = COALESCE(?, subject_id),
        question_text = COALESCE(?, question_text),
        option_a = COALESCE(?, option_a),
        option_b = COALESCE(?, option_b),
        option_c = COALESCE(?, option_c),
        option_d = COALESCE(?, option_d),
        correct_option = COALESCE(?, correct_option),
        explanation = COALESCE(?, explanation),
        difficulty = COALESCE(?, difficulty),
        source = COALESCE(?, source),
        is_active = COALESCE(?, is_active),
        updated_at = NOW()
      WHERE id = ?
    `, [categoryId||null, subjectId||null, questionText||null, optionA||null, optionB||null, optionC||null, optionD||null,
        correctOption ? correctOption.toUpperCase() : null, explanation||null, difficulty||null, source||null,
        isActive !== undefined ? (isActive ? 1 : 0) : null, id]);

    const { rows } = await db.query('SELECT * FROM tp_questions WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Question not found' });
    res.json({ success: true, question: rows[0] });
  } catch (err) { next(err); }
};

const deleteQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    await db.query('UPDATE tp_questions SET is_active = 0 WHERE id = ?', [id]);
    res.json({ success: true, message: 'Question deactivated' });
  } catch (err) { next(err); }
};

// ── Categories ───────────────────────────────────────────────────────────────

const getCategories = async (req, res, next) => {
  try {
    const { rows } = await db.query(`
      SELECT c.*,
             COUNT(DISTINCT s.id) as subject_count,
             COUNT(DISTINCT q.id) as question_count
      FROM tp_categories c
      LEFT JOIN tp_subjects s ON s.category_id = c.id AND s.is_active = 1
      LEFT JOIN tp_questions q ON q.category_id = c.id AND q.is_active = 1
      GROUP BY c.id
      ORDER BY c.sort_order, c.name
    `);
    res.json({ success: true, categories: rows });
  } catch (err) { next(err); }
};

const createCategory = async (req, res, next) => {
  try {
    const { name, slug, description, sortOrder } = req.body;
    if (!name || !slug) return res.status(400).json({ success: false, message: 'name and slug required' });
    const id = uuidv4();
    await db.query(
      'INSERT INTO tp_categories (id, name, slug, description, sort_order) VALUES (?, ?, ?, ?, ?)',
      [id, name, slug, description || null, sortOrder || 0]
    );
    const { rows } = await db.query('SELECT * FROM tp_categories WHERE id = ?', [id]);
    res.status(201).json({ success: true, category: rows[0] });
  } catch (err) { next(err); }
};

const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, slug, description, sortOrder, isActive } = req.body;
    await db.query(`
      UPDATE tp_categories SET
        name = COALESCE(?, name),
        slug = COALESCE(?, slug),
        description = COALESCE(?, description),
        sort_order = COALESCE(?, sort_order),
        is_active = COALESCE(?, is_active)
      WHERE id = ?
    `, [name||null, slug||null, description||null, sortOrder !== undefined ? sortOrder : null,
        isActive !== undefined ? (isActive ? 1 : 0) : null, id]);
    const { rows } = await db.query('SELECT * FROM tp_categories WHERE id = ?', [id]);
    res.json({ success: true, category: rows[0] });
  } catch (err) { next(err); }
};

// ── Subjects ─────────────────────────────────────────────────────────────────

const getSubjects = async (req, res, next) => {
  try {
    const { categoryId } = req.query;
    const where = categoryId ? 'WHERE s.category_id = ?' : '';
    const params = categoryId ? [categoryId] : [];
    const { rows } = await db.query(`
      SELECT s.*, c.name as category_name,
             COUNT(q.id) as question_count
      FROM tp_subjects s
      LEFT JOIN tp_categories c ON c.id = s.category_id
      LEFT JOIN tp_questions q ON q.subject_id = s.id AND q.is_active = 1
      ${where}
      GROUP BY s.id
      ORDER BY c.name, s.name
    `, params);
    res.json({ success: true, subjects: rows });
  } catch (err) { next(err); }
};

const createSubject = async (req, res, next) => {
  try {
    const { categoryId, name, slug } = req.body;
    if (!categoryId || !name || !slug) return res.status(400).json({ success: false, message: 'categoryId, name and slug required' });
    const id = uuidv4();
    await db.query('INSERT INTO tp_subjects (id, category_id, name, slug) VALUES (?, ?, ?, ?)', [id, categoryId, name, slug]);
    const { rows } = await db.query('SELECT * FROM tp_subjects WHERE id = ?', [id]);
    res.status(201).json({ success: true, subject: rows[0] });
  } catch (err) { next(err); }
};

const updateSubject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, slug, isActive } = req.body;
    await db.query(`
      UPDATE tp_subjects SET
        name = COALESCE(?, name),
        slug = COALESCE(?, slug),
        is_active = COALESCE(?, is_active)
      WHERE id = ?
    `, [name||null, slug||null, isActive !== undefined ? (isActive ? 1 : 0) : null, id]);
    const { rows } = await db.query('SELECT * FROM tp_subjects WHERE id = ?', [id]);
    res.json({ success: true, subject: rows[0] });
  } catch (err) { next(err); }
};

// ── Institutes ───────────────────────────────────────────────────────────────

const getInstitutes = async (req, res, next) => {
  try {
    const { rows } = await db.query(`
      SELECT i.*, COUNT(u.id) as user_count
      FROM tp_institutes i
      LEFT JOIN tp_users u ON u.institute_id = i.id AND u.is_active = 1
      GROUP BY i.id
      ORDER BY i.name
    `);
    res.json({ success: true, institutes: rows });
  } catch (err) { next(err); }
};

const createInstitute = async (req, res, next) => {
  try {
    const { name, code, address, contactMobile, contactEmail } = req.body;
    if (!name || !code) return res.status(400).json({ success: false, message: 'name and code required' });
    const id = uuidv4();
    await db.query(
      'INSERT INTO tp_institutes (id, name, code, address, contact_mobile, contact_email) VALUES (?, ?, ?, ?, ?, ?)',
      [id, name, code, address || null, contactMobile || null, contactEmail || null]
    );
    const { rows } = await db.query('SELECT * FROM tp_institutes WHERE id = ?', [id]);
    res.status(201).json({ success: true, institute: rows[0] });
  } catch (err) { next(err); }
};

const updateInstitute = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, code, address, contactMobile, contactEmail, isActive } = req.body;
    await db.query(`
      UPDATE tp_institutes SET
        name = COALESCE(?, name),
        code = COALESCE(?, code),
        address = COALESCE(?, address),
        contact_mobile = COALESCE(?, contact_mobile),
        contact_email = COALESCE(?, contact_email),
        is_active = COALESCE(?, is_active),
        updated_at = NOW()
      WHERE id = ?
    `, [name||null, code||null, address||null, contactMobile||null, contactEmail||null,
        isActive !== undefined ? (isActive ? 1 : 0) : null, id]);
    const { rows } = await db.query('SELECT * FROM tp_institutes WHERE id = ?', [id]);
    res.json({ success: true, institute: rows[0] });
  } catch (err) { next(err); }
};

// ── Users ────────────────────────────────────────────────────────────────────

const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, categoryId, isActive } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [];
    const where = [];

    if (search) { where.push('(u.name LIKE ? OR u.mobile LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
    if (categoryId) { where.push('u.category_id = ?'); params.push(categoryId); }
    if (isActive !== undefined) { where.push('u.is_active = ?'); params.push(isActive === 'true' ? 1 : 0); }

    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const { rows: users } = await db.query(`
      SELECT u.id, u.mobile, u.name, u.email, u.is_active, u.is_admin,
             u.profile_completed, u.last_login_at, u.created_at,
             c.name as category_name, i.name as institute_name,
             COUNT(DISTINCT t.id) as total_tests,
             COUNT(DISTINCT CASE WHEN t.status='completed' THEN t.id END) as completed_tests
      FROM tp_users u
      LEFT JOIN tp_categories c ON c.id = u.category_id
      LEFT JOIN tp_institutes i ON i.id = u.institute_id
      LEFT JOIN tp_tests t ON t.user_id = u.id
      ${whereClause}
      GROUP BY u.id
      ORDER BY u.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    const { rows: countRows } = await db.query(
      `SELECT COUNT(*) as total FROM tp_users u ${whereClause}`, params
    );

    res.json({ success: true, users, total: countRows[0].total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;
    if (req.user.id === id) return res.status(400).json({ success: false, message: 'Cannot modify your own account' });
    await db.query('UPDATE tp_users SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
    res.json({ success: true, message: `User ${isActive ? 'activated' : 'deactivated'}` });
  } catch (err) { next(err); }
};

// ── Tests ────────────────────────────────────────────────────────────────────

const getTests = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, userId, categoryId } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [];
    const where = [];

    if (status) { where.push('t.status = ?'); params.push(status); }
    if (userId) { where.push('t.user_id = ?'); params.push(userId); }
    if (categoryId) { where.push('t.category_id = ?'); params.push(categoryId); }

    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const { rows: tests } = await db.query(`
      SELECT t.id, t.title, t.status, t.total_questions, t.time_limit_minutes,
             t.started_at, t.submitted_at, t.created_at,
             u.name as user_name, u.mobile,
             c.name as category_name,
             r.score, r.correct, r.incorrect, r.skipped, r.time_taken_seconds
      FROM tp_tests t
      JOIN tp_users u ON u.id = t.user_id
      LEFT JOIN tp_categories c ON c.id = t.category_id
      LEFT JOIN tp_test_results r ON r.test_id = t.id
      ${whereClause}
      ORDER BY t.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    const { rows: countRows } = await db.query(
      `SELECT COUNT(*) as total FROM tp_tests t ${whereClause}`, params
    );

    res.json({ success: true, tests, total: countRows[0].total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
};

// ── Notifications ────────────────────────────────────────────────────────────

const broadcastNotification = async (req, res, next) => {
  try {
    const { title, body, type = 'broadcast' } = req.body;
    if (!title?.trim() || !body?.trim()) {
      return res.status(400).json({ success: false, message: 'title and body are required' });
    }
    const { rows: users } = await db.query('SELECT id FROM tp_users WHERE is_active = 1');
    await Promise.all(users.map(u => notifService.create(u.id, type, title.trim(), body.trim(), {})));
    res.json({ success: true, count: users.length, message: `Broadcast sent to ${users.length} users` });
  } catch (err) { next(err); }
};

const getRecentBroadcasts = async (req, res, next) => {
  try {
    const { rows } = await db.query(`
      SELECT title, body, type, created_at
      FROM tp_notifications
      WHERE type = 'broadcast'
      GROUP BY title, body, type, created_at
      ORDER BY created_at DESC
      LIMIT 20
    `);
    res.json({ success: true, broadcasts: rows });
  } catch (err) { next(err); }
};

module.exports = {
  getDashboardStats,
  getQuestions, createQuestion, updateQuestion, deleteQuestion,
  getCategories, createCategory, updateCategory,
  getSubjects, createSubject, updateSubject,
  getInstitutes, createInstitute, updateInstitute,
  getUsers, updateUser,
  getTests,
  broadcastNotification, getRecentBroadcasts,
};
