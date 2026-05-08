const { verifyAccessToken } = require('../services/jwtService');
const db = require('../config/database');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    const { rows } = await db.query(
      'SELECT id, mobile, name, category_id, institute_id, is_active, profile_completed, is_admin, role FROM tp_users WHERE id = ?',
      [decoded.userId]
    );
    if (!rows.length || !rows[0].is_active) {
      return res.status(401).json({ success: false, message: 'User not found or inactive', code: 'USER_NOT_FOUND' });
    }
    req.user = rows[0];
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

const requireProfileComplete = (req, res, next) => {
  if (!req.user.profile_completed) {
    return res.status(403).json({
      success: false,
      message: 'Please complete your profile first',
      code: 'PROFILE_INCOMPLETE',
    });
  }
  next();
};

module.exports = { authenticate, requireProfileComplete };
