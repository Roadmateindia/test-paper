const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

// ── Helpers ──────────────────────────────────────────────────────────────────

const isSuperAdmin = (req) => req.user?.role === 'super_admin';
const isInstituteAdmin = (req) => req.user?.role === 'institute_admin';

// ── Dashboard ────────────────────────────────────────────────────────────────

const getDashboardStats = async (req, res, next) => {
  try {
    const instituteId = req.user.institute_id;
    const scoped = isInstituteAdmin(req);

    let userQuery, questionQuery, testQuery, categoryQuery;

    if (scoped) {
      userQuery = db.query(
        'SELECT COUNT(*) as total, SUM(is_active) as active, SUM(profile_completed) as profiled FROM tp_users WHERE institute_id = ?',
        [instituteId]
      );
      questionQuery = db.query('SELECT COUNT(*) as total, SUM(is_active) as active FROM questions');
      testQuery = db.query(`
        SELECT COUNT(*) as total,
               SUM(status='completed') as completed,
               SUM(status='active') as active_now,
               SUM(status='expired') as expired
        FROM tests t
        JOIN tp_users u ON u.id = t.user_id
        WHERE u.institute_id = ?
      `, [instituteId]);
      categoryQuery = db.query('SELECT COUNT(*) as total FROM categories WHERE is_active=1');
    } else {
      userQuery = db.query('SELECT COUNT(*) as total, SUM(is_active) as active, SUM(profile_completed) as profiled FROM tp_users');
      questionQuery = db.query('SELECT COUNT(*) as total, SUM(is_active) as active FROM questions');
      testQuery = db.query(`SELECT COUNT(*) as total,
                SUM(status='completed') as completed,
                SUM(status='active') as active_now,
                SUM(status='expired') as expired
              FROM tests`);
      categoryQuery = db.query('SELECT COUNT(*) as total FROM categories WHERE is_active=1');
    }

    const [users, questions, tests, categories] = await Promise.all([
      userQuery, questionQuery, testQuery, categoryQuery,
    ]);

    let recentTestsQuery;
    if (scoped) {
      recentTestsQuery = db.query(`
        SELECT t.id, t.title, t.status, t.created_at,
               u.name as user_name, u.mobile,
               r.score, r.correct, r.total_questions
        FROM tests t
        JOIN tp_users u ON u.id = t.user_id
        LEFT JOIN test_results r ON r.test_id = t.id
        WHERE u.institute_id = ?
        ORDER BY t.created_at DESC LIMIT 10
      `, [instituteId]);
    } else {
      recentTestsQuery = db.query(`
        SELECT t.id, t.title, t.status, t.created_at,
               u.name as user_name, u.mobile,
               r.score, r.correct, r.total_questions
        FROM tests t
        JOIN tp_users u ON u.id = t.user_id
        LEFT JOIN test_results r ON r.test_id = t.id
        ORDER BY t.created_at DESC LIMIT 10
      `);
    }

    const { rows: recentTests } = await recentTestsQuery;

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
      FROM questions q
      LEFT JOIN categories c ON c.id = q.category_id
      LEFT JOIN subjects s ON s.id = q.subject_id
      ${whereClause}
      ORDER BY q.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    const { rows: countRows } = await db.query(
      `SELECT COUNT(*) as total FROM questions q ${whereClause}`, params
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
      INSERT INTO questions (id, category_id, subject_id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation, difficulty, source)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, categoryId, subjectId || null, questionText, optionA, optionB, optionC, optionD, correctOption.toUpperCase(), explanation || null, difficulty || 'medium', source || null]);

    const { rows } = await db.query('SELECT * FROM questions WHERE id = ?', [id]);
    res.status(201).json({ success: true, question: rows[0] });
  } catch (err) { next(err); }
};

const updateQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { categoryId, subjectId, questionText, optionA, optionB, optionC, optionD, correctOption, explanation, difficulty, source, isActive } = req.body;

    await db.query(`
      UPDATE questions SET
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

    const { rows } = await db.query('SELECT * FROM questions WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Question not found' });
    res.json({ success: true, question: rows[0] });
  } catch (err) { next(err); }
};

const deleteQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    await db.query('UPDATE questions SET is_active = 0 WHERE id = ?', [id]);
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
      FROM categories c
      LEFT JOIN subjects s ON s.category_id = c.id AND s.is_active = 1
      LEFT JOIN questions q ON q.category_id = c.id AND q.is_active = 1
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
      'INSERT INTO categories (id, name, slug, description, sort_order) VALUES (?, ?, ?, ?, ?)',
      [id, name, slug, description || null, sortOrder || 0]
    );
    const { rows } = await db.query('SELECT * FROM categories WHERE id = ?', [id]);
    res.status(201).json({ success: true, category: rows[0] });
  } catch (err) { next(err); }
};

const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, slug, description, sortOrder, isActive } = req.body;
    await db.query(`
      UPDATE categories SET
        name = COALESCE(?, name),
        slug = COALESCE(?, slug),
        description = COALESCE(?, description),
        sort_order = COALESCE(?, sort_order),
        is_active = COALESCE(?, is_active)
      WHERE id = ?
    `, [name||null, slug||null, description||null, sortOrder !== undefined ? sortOrder : null,
        isActive !== undefined ? (isActive ? 1 : 0) : null, id]);
    const { rows } = await db.query('SELECT * FROM categories WHERE id = ?', [id]);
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
      FROM subjects s
      LEFT JOIN categories c ON c.id = s.category_id
      LEFT JOIN questions q ON q.subject_id = s.id AND q.is_active = 1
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
    await db.query('INSERT INTO subjects (id, category_id, name, slug) VALUES (?, ?, ?, ?)', [id, categoryId, name, slug]);
    const { rows } = await db.query('SELECT * FROM subjects WHERE id = ?', [id]);
    res.status(201).json({ success: true, subject: rows[0] });
  } catch (err) { next(err); }
};

const updateSubject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, slug, isActive } = req.body;
    await db.query(`
      UPDATE subjects SET
        name = COALESCE(?, name),
        slug = COALESCE(?, slug),
        is_active = COALESCE(?, is_active)
      WHERE id = ?
    `, [name||null, slug||null, isActive !== undefined ? (isActive ? 1 : 0) : null, id]);
    const { rows } = await db.query('SELECT * FROM subjects WHERE id = ?', [id]);
    res.json({ success: true, subject: rows[0] });
  } catch (err) { next(err); }
};

// ── Institutes ───────────────────────────────────────────────────────────────

const getInstitutes = async (req, res, next) => {
  try {
    const { rows } = await db.query(`
      SELECT i.*, COUNT(u.id) as user_count
      FROM institutes i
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
      'INSERT INTO institutes (id, name, code, address, contact_mobile, contact_email) VALUES (?, ?, ?, ?, ?, ?)',
      [id, name, code, address || null, contactMobile || null, contactEmail || null]
    );
    const { rows } = await db.query('SELECT * FROM institutes WHERE id = ?', [id]);
    res.status(201).json({ success: true, institute: rows[0] });
  } catch (err) { next(err); }
};

const updateInstitute = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, code, address, contactMobile, contactEmail, isActive } = req.body;
    await db.query(`
      UPDATE institutes SET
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
    const { rows } = await db.query('SELECT * FROM institutes WHERE id = ?', [id]);
    res.json({ success: true, institute: rows[0] });
  } catch (err) { next(err); }
};

// ── Users ────────────────────────────────────────────────────────────────────

const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, categoryId, instituteId, isActive, role } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const params = [];
    const where = [];

    // institute_admin can only see their own institute's users
    if (isInstituteAdmin(req)) {
      where.push('u.institute_id = ?');
      params.push(req.user.institute_id);
    } else if (instituteId) {
      where.push('u.institute_id = ?');
      params.push(instituteId);
    }

    if (search) { where.push('(u.name LIKE ? OR u.mobile LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
    if (categoryId) { where.push('u.category_id = ?'); params.push(categoryId); }
    if (isActive !== undefined && isActive !== '') { where.push('u.is_active = ?'); params.push(isActive === 'true' ? 1 : 0); }
    if (role) { where.push('u.role = ?'); params.push(role); }

    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const { rows: users } = await db.query(`
      SELECT u.id, u.mobile, u.name, u.email, u.is_active, u.is_admin, u.role,
             u.profile_completed, u.last_login_at, u.created_at,
             c.name as category_name, i.name as institute_name, i.id as institute_id,
             COUNT(DISTINCT t.id) as total_tests,
             COUNT(DISTINCT CASE WHEN t.status='completed' THEN t.id END) as completed_tests
      FROM tp_users u
      LEFT JOIN categories c ON c.id = u.category_id
      LEFT JOIN institutes i ON i.id = u.institute_id
      LEFT JOIN tests t ON t.user_id = u.id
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

const createUser = async (req, res, next) => {
  try {
    const { mobile, name, email, categoryId, instituteId, role: newRole } = req.body;

    if (!mobile || !/^[6-9]\d{9}$/.test(mobile)) {
      return res.status(400).json({ success: false, message: 'Valid 10-digit mobile number required' });
    }

    // institute_admin can only create students in their own institute
    let targetInstituteId = instituteId || null;
    let targetRole = newRole || 'student';
    if (isInstituteAdmin(req)) {
      targetInstituteId = req.user.institute_id;
      targetRole = 'student';
    }

    // Validate role value
    const validRoles = ['student', 'institute_admin', 'super_admin'];
    if (!validRoles.includes(targetRole)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }
    // Only super_admin can create super_admin accounts
    if (targetRole === 'super_admin' && !isSuperAdmin(req)) {
      return res.status(403).json({ success: false, message: 'Cannot assign super_admin role' });
    }

    const { rows: existing } = await db.query('SELECT id FROM tp_users WHERE mobile = ?', [mobile]);
    if (existing.length) {
      return res.status(409).json({ success: false, message: 'User with this mobile already exists' });
    }

    const id = uuidv4();
    const isComplete = !!(name && categoryId);
    const isAdminFlag = targetRole !== 'student' ? 1 : 0;

    await db.query(`
      INSERT INTO tp_users (id, mobile, name, email, category_id, institute_id, role, is_admin, is_verified, profile_completed)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `, [id, mobile, name || null, email || null, categoryId || null, targetInstituteId, targetRole, isAdminFlag, isComplete ? 1 : 0]);

    const { rows } = await db.query(`
      SELECT u.id, u.mobile, u.name, u.email, u.is_active, u.role, u.profile_completed, u.created_at,
             c.name as category_name, i.name as institute_name
      FROM tp_users u
      LEFT JOIN categories c ON c.id = u.category_id
      LEFT JOIN institutes i ON i.id = u.institute_id
      WHERE u.id = ?
    `, [id]);

    res.status(201).json({ success: true, user: rows[0] });
  } catch (err) { next(err); }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive, role: newRole, name, email, categoryId, instituteId } = req.body;

    if (req.user.id === id) {
      return res.status(400).json({ success: false, message: 'Cannot modify your own account here' });
    }

    const { rows: target } = await db.query('SELECT * FROM tp_users WHERE id = ?', [id]);
    if (!target.length) return res.status(404).json({ success: false, message: 'User not found' });
    const targetUser = target[0];

    // institute_admin can only modify users in their own institute
    if (isInstituteAdmin(req)) {
      if (targetUser.institute_id !== req.user.institute_id) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
      // institute_admin cannot change roles
      if (newRole !== undefined) {
        return res.status(403).json({ success: false, message: 'Cannot change roles' });
      }
    }

    // Prevent demoting super_admin accounts unless you are super_admin
    if (targetUser.role === 'super_admin' && !isSuperAdmin(req)) {
      return res.status(403).json({ success: false, message: 'Cannot modify super admin accounts' });
    }

    const updates = [];
    const params = [];

    if (isActive !== undefined) { updates.push('is_active = ?'); params.push(isActive ? 1 : 0); }
    if (name !== undefined) { updates.push('name = ?'); params.push(name || null); }
    if (email !== undefined) { updates.push('email = ?'); params.push(email || null); }
    if (categoryId !== undefined) { updates.push('category_id = ?'); params.push(categoryId || null); }
    if (instituteId !== undefined && isSuperAdmin(req)) { updates.push('institute_id = ?'); params.push(instituteId || null); }

    if (newRole !== undefined && isSuperAdmin(req)) {
      const validRoles = ['student', 'institute_admin', 'super_admin'];
      if (!validRoles.includes(newRole)) {
        return res.status(400).json({ success: false, message: 'Invalid role' });
      }
      updates.push('role = ?');
      params.push(newRole);
      updates.push('is_admin = ?');
      params.push(newRole !== 'student' ? 1 : 0);
    }

    if (!updates.length) return res.status(400).json({ success: false, message: 'No fields to update' });

    updates.push('updated_at = NOW()');
    params.push(id);

    await db.query(`UPDATE tp_users SET ${updates.join(', ')} WHERE id = ?`, params);

    const { rows } = await db.query(`
      SELECT u.id, u.mobile, u.name, u.email, u.is_active, u.role, u.profile_completed, u.created_at,
             c.name as category_name, i.name as institute_name
      FROM tp_users u
      LEFT JOIN categories c ON c.id = u.category_id
      LEFT JOIN institutes i ON i.id = u.institute_id
      WHERE u.id = ?
    `, [id]);

    res.json({ success: true, message: 'User updated', user: rows[0] });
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

    // institute_admin sees only their institute's tests
    if (isInstituteAdmin(req)) {
      where.push('u.institute_id = ?');
      params.push(req.user.institute_id);
    }

    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const { rows: tests } = await db.query(`
      SELECT t.id, t.title, t.status, t.total_questions, t.time_limit_minutes,
             t.started_at, t.submitted_at, t.created_at,
             u.name as user_name, u.mobile,
             c.name as category_name,
             r.score, r.correct, r.incorrect, r.skipped, r.time_taken_seconds
      FROM tests t
      JOIN tp_users u ON u.id = t.user_id
      LEFT JOIN categories c ON c.id = t.category_id
      LEFT JOIN test_results r ON r.test_id = t.id
      ${whereClause}
      ORDER BY t.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    const { rows: countRows } = await db.query(
      `SELECT COUNT(*) as total FROM tests t JOIN tp_users u ON u.id = t.user_id ${whereClause}`, params
    );

    res.json({ success: true, tests, total: countRows[0].total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
};

module.exports = {
  getDashboardStats,
  getQuestions, createQuestion, updateQuestion, deleteQuestion,
  getCategories, createCategory, updateCategory,
  getSubjects, createSubject, updateSubject,
  getInstitutes, createInstitute, updateInstitute,
  getUsers, createUser, updateUser,
  getTests,
};
