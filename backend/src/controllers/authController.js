const { requestOTP, verifyOTP } = require('../services/otpService');
const { generateTokens, verifyRefreshToken } = require('../services/jwtService');
const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');

// POST /api/auth/send-otp
const sendOTP = async (req, res, next) => {
  try {
    const { mobile } = req.body;
    if (!mobile || !/^[6-9]\d{9}$/.test(mobile)) {
      return res.status(400).json({ success: false, message: 'Invalid mobile number' });
    }
    const otp = await requestOTP(mobile);
    const response = { success: true, message: 'OTP sent successfully' };
    if (process.env.NODE_ENV === 'development') {
      response.otp = otp;
      response.note = 'OTP included only in development mode';
    }
    res.json(response);
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/verify-otp
const verifyOTPAndLogin = async (req, res, next) => {
  try {
    const { mobile, otp } = req.body;
    if (!mobile || !otp) {
      return res.status(400).json({ success: false, message: 'Mobile and OTP are required' });
    }
    const result = await verifyOTP(mobile, otp);
    if (!result.valid) {
      return res.status(400).json({ success: false, message: result.reason });
    }

    let { rows } = await db.query('SELECT * FROM tp_users WHERE mobile = ?', [mobile]);
    let user;
    let isNewUser = false;

    if (rows.length === 0) {
      const newId = uuidv4();
      await db.query(
        'INSERT INTO tp_users (id, mobile, is_verified) VALUES (?, ?, 1)',
        [newId, mobile]
      );
      const { rows: newUsers } = await db.query('SELECT * FROM tp_users WHERE id = ?', [newId]);
      user = newUsers[0];
      isNewUser = true;
    } else {
      user = rows[0];
      await db.query(
        'UPDATE tp_users SET is_verified = 1, last_login_at = NOW() WHERE id = ?',
        [user.id]
      );
    }

    const { accessToken, refreshToken } = generateTokens(user.id);
    logger.info(`User ${user.id} logged in`);

    const { rows: subRows } = await db.query(
      `SELECT status FROM tp_subscriptions WHERE user_id = ? LIMIT 1`,
      [user.id]
    );
    const hasSubscription = !!user.is_admin || (subRows[0]?.status === 'active');

    res.json({
      success: true,
      message: isNewUser ? 'Account created successfully' : 'Login successful',
      isNewUser,
      profileCompleted: !!user.profile_completed,
      tokens: { accessToken, refreshToken },
      user: {
        id: user.id,
        mobile: user.mobile,
        name: user.name,
        categoryId: user.category_id,
        instituteId: user.institute_id,
        profileCompleted: !!user.profile_completed,
        isAdmin: !!user.is_admin,
        hasSubscription,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/refresh
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return res.status(400).json({ success: false, message: 'Refresh token required' });
    const decoded = verifyRefreshToken(token);
    const { rows } = await db.query('SELECT id FROM tp_users WHERE id = ? AND is_active = 1', [decoded.userId]);
    if (!rows.length) return res.status(401).json({ success: false, message: 'User not found' });
    const tokens = generateTokens(decoded.userId);
    res.json({ success: true, tokens });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout
const logout = async (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
};

module.exports = { sendOTP, verifyOTPAndLogin, refreshToken, logout };
