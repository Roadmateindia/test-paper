const db = require('../config/database');

// GET /api/categories
const getCategories = async (req, res, next) => {
  try {
    const { rows } = await db.query(`
      SELECT id, name, slug, description, icon_url, sort_order
      FROM tp_categories
      WHERE is_active = 1
      ORDER BY sort_order ASC, name ASC
    `);
    res.json({ success: true, categories: rows });
  } catch (err) {
    next(err);
  }
};

// GET /api/categories/:categoryId/subjects
const getSubjects = async (req, res, next) => {
  try {
    const { categoryId } = req.params;
    const { rows } = await db.query(`
      SELECT s.id, s.name, s.slug,
             COUNT(q.id) as question_count
      FROM tp_subjects s
      LEFT JOIN tp_questions q ON q.subject_id = s.id AND q.is_active = 1
      WHERE s.category_id = ? AND s.is_active = 1
      GROUP BY s.id, s.name, s.slug
      ORDER BY s.name ASC
    `, [categoryId]);
    res.json({ success: true, subjects: rows });
  } catch (err) {
    next(err);
  }
};

// GET /api/institutes
const getInstitutes = async (req, res, next) => {
  try {
    const { search } = req.query;
    let query = 'SELECT id, name, code, address FROM tp_institutes WHERE is_active = 1';
    const params = [];
    if (search) {
      query += ' AND (name LIKE ? OR code LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    query += ' ORDER BY name ASC LIMIT 50';
    const { rows } = await db.query(query, params);
    res.json({ success: true, institutes: rows });
  } catch (err) {
    next(err);
  }
};

module.exports = { getCategories, getSubjects, getInstitutes };
