const db = require('../config/database');

// GET /api/user/profile
const getProfile = async (req, res, next) => {
  try {
    const { rows } = await db.query(`
      SELECT u.id, u.mobile, u.name, u.email, u.profile_completed, u.is_admin,
             u.created_at, u.last_login_at,
             c.id as category_id, c.name as category_name, c.slug as category_slug,
             i.id as institute_id, i.name as institute_name, i.code as institute_code,
             s.status as sub_status
      FROM tp_users u
      LEFT JOIN tp_categories c ON c.id = u.category_id
      LEFT JOIN tp_institutes i ON i.id = u.institute_id
      LEFT JOIN tp_subscriptions s ON s.user_id = u.id
      WHERE u.id = ?
    `, [req.user.id]);

    if (!rows.length) return res.status(404).json({ success: false, message: 'User not found' });
    const user = rows[0];
    res.json({
      success: true,
      user: {
        id: user.id,
        mobile: user.mobile,
        name: user.name,
        email: user.email,
        profileCompleted: !!user.profile_completed,
        isAdmin: !!user.is_admin,
        hasSubscription: !!user.is_admin || user.sub_status === 'active',
        createdAt: user.created_at,
        lastLoginAt: user.last_login_at,
        category: user.category_id ? { id: user.category_id, name: user.category_name, slug: user.category_slug } : null,
        institute: user.institute_id ? { id: user.institute_id, name: user.institute_name, code: user.institute_code } : null,
      },
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/user/profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, email, categoryId, instituteId, referralCode } = req.body;
    const userId = req.user.id;

    if (categoryId) {
      const { rows } = await db.query('SELECT id FROM tp_categories WHERE id = ? AND is_active = 1', [categoryId]);
      if (!rows.length) return res.status(400).json({ success: false, message: 'Invalid category' });
    }
    if (instituteId) {
      const { rows } = await db.query('SELECT id FROM tp_institutes WHERE id = ? AND is_active = 1', [instituteId]);
      if (!rows.length) return res.status(400).json({ success: false, message: 'Invalid institute' });
    }

    const wasComplete = !!req.user.profile_completed;
    const isComplete = !!(name && categoryId);

    // Apply referral code if provided (first time only, non-blocking on failure)
    if (referralCode && !wasComplete) {
      const refSvc = require('../services/referralService');
      refSvc.applyReferralCode(userId, referralCode).catch(() => {});
    }

    await db.query(`
      UPDATE tp_users
      SET name = COALESCE(?, name),
          email = COALESCE(?, email),
          category_id = COALESCE(?, category_id),
          institute_id = COALESCE(?, institute_id),
          profile_completed = ?,
          updated_at = NOW()
      WHERE id = ?
    `, [name || null, email || null, categoryId || null, instituteId || null, isComplete ? 1 : 0, userId]);

    // If profile just became complete, check if referrer deserves a reward
    if (!wasComplete && isComplete) {
      const refSvc = require('../services/referralService');
      db.query('SELECT referred_by FROM tp_users WHERE id = ?', [userId])
        .then(async ({ rows: uRows }) => {
          const refCode = uRows[0]?.referred_by;
          if (!refCode) return;
          const { rows: rRows } = await db.query('SELECT id FROM tp_users WHERE referral_code = ?', [refCode]);
          if (rRows[0]?.id) refSvc.checkAndRewardReferrer(rRows[0].id).catch(() => {});
        }).catch(() => {});
    }

    const { rows } = await db.query(
      'SELECT id, mobile, name, email, category_id, institute_id, profile_completed FROM tp_users WHERE id = ?',
      [userId]
    );
    const u = rows[0];
    res.json({
      success: true,
      message: 'Profile updated',
      user: {
        id: u.id,
        mobile: u.mobile,
        name: u.name,
        email: u.email,
        categoryId: u.category_id,
        instituteId: u.institute_id,
        profileCompleted: !!u.profile_completed,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/user/stats
const getUserStats = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { rows } = await db.query(`
      SELECT
        COUNT(DISTINCT t.id) as total_tests,
        COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END) as completed_tests,
        AVG(CASE WHEN r.score IS NOT NULL THEN r.score END) as avg_score,
        MAX(r.score) as best_score,
        SUM(r.correct) as total_correct,
        SUM(r.total_questions) as total_questions_attempted,
        COUNT(DISTINCT uqh.question_id) as unique_questions_seen
      FROM tp_users u
      LEFT JOIN tp_tests t ON t.user_id = u.id
      LEFT JOIN tp_test_results r ON r.test_id = t.id
      LEFT JOIN tp_user_question_history uqh ON uqh.user_id = u.id
      WHERE u.id = ?
    `, [userId]);

    const { rows: recentTests } = await db.query(`
      SELECT t.id, t.title, t.status, t.created_at,
             r.score, r.correct, r.total_questions, r.time_taken_seconds
      FROM tp_tests t
      LEFT JOIN tp_test_results r ON r.test_id = t.id
      WHERE t.user_id = ?
      ORDER BY t.created_at DESC
      LIMIT 5
    `, [userId]);

    res.json({ success: true, stats: { ...rows[0], recentTests } });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProfile, updateProfile, getUserStats };
