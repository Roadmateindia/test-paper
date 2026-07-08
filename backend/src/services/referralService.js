'use strict';
const { pool } = require('../config/database');
const { creditReferralReward } = require('./walletService');

const REFERRAL_REWARD = 100;
const REFERRAL_MILESTONE = 10;
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const generateCode = () =>
  Array.from({ length: 6 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('');

const getOrCreateReferralCode = async (userId) => {
  const [rows] = await pool.execute(`SELECT referral_code FROM tp_users WHERE id = ?`, [userId]);
  if (!rows.length) throw new Error('User not found');
  if (rows[0].referral_code) return rows[0].referral_code;

  let code;
  for (let i = 0; i < 10; i++) {
    code = generateCode();
    const [existing] = await pool.execute(`SELECT id FROM tp_users WHERE referral_code = ?`, [code]);
    if (!existing.length) break;
  }
  await pool.execute(`UPDATE tp_users SET referral_code = ? WHERE id = ?`, [code, userId]);
  return code;
};

const applyReferralCode = async (userId, code) => {
  if (!code) return null;
  const upper = code.trim().toUpperCase();
  const [referrers] = await pool.execute(
    `SELECT id FROM tp_users WHERE referral_code = ? AND id != ?`, [upper, userId]
  );
  if (!referrers.length) throw new Error('Invalid referral code');
  const [user] = await pool.execute(`SELECT referred_by FROM tp_users WHERE id = ?`, [userId]);
  if (user[0]?.referred_by) return null; // already applied, silently skip
  await pool.execute(`UPDATE tp_users SET referred_by = ? WHERE id = ?`, [upper, userId]);
  return referrers[0].id;
};

const checkAndRewardReferrer = async (referrerId) => {
  const code = await getOrCreateReferralCode(referrerId);
  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) as total FROM tp_users WHERE referred_by = ? AND profile_completed = 1`, [code]
  );
  const milestones = Math.floor(total / REFERRAL_MILESTONE);
  if (milestones === 0) return;

  const [[{ max_milestone }]] = await pool.execute(
    `SELECT COALESCE(MAX(milestone), 0) as max_milestone FROM tp_referral_rewards WHERE user_id = ?`, [referrerId]
  );

  for (let m = (max_milestone || 0) + 1; m <= milestones; m++) {
    const [result] = await pool.execute(
      `INSERT IGNORE INTO tp_referral_rewards (user_id, milestone, amount) VALUES (?, ?, ?)`,
      [referrerId, m, REFERRAL_REWARD]
    );
    if (result.affectedRows > 0) {
      await creditReferralReward(
        referrerId, REFERRAL_REWARD,
        `Referral reward — ${m * REFERRAL_MILESTONE} friends joined`
      );
    }
  }
};

const getReferralStats = async (userId) => {
  const code = await getOrCreateReferralCode(userId);
  const [referred] = await pool.execute(
    `SELECT u.id, u.name, u.mobile, u.profile_completed, u.created_at, c.name as category_name
     FROM tp_users u
     LEFT JOIN tp_categories c ON c.id = u.category_id
     WHERE u.referred_by = ?
     ORDER BY u.created_at DESC`, [code]
  );
  const completed = referred.filter(r => r.profile_completed).length;
  const progress = completed % REFERRAL_MILESTONE;
  const [rewards] = await pool.execute(
    `SELECT * FROM tp_referral_rewards WHERE user_id = ? ORDER BY milestone DESC`, [userId]
  );
  return {
    referral_code: code,
    total_referred: referred.length,
    completed_count: completed,
    progress_to_next: progress,
    milestone_size: REFERRAL_MILESTONE,
    reward_amount: REFERRAL_REWARD,
    total_earned: rewards.reduce((s, r) => s + parseFloat(r.amount), 0),
    rewards,
    referred_users: referred,
  };
};

const getLiveUsers = async () => {
  const [byCategory] = await pool.execute(
    `SELECT c.id as category_id, c.name as category_name, COUNT(u.id) as live_count
     FROM tp_users u
     JOIN tp_categories c ON c.id = u.category_id
     WHERE u.last_seen_at > NOW() - INTERVAL 15 MINUTE AND u.is_active = 1
     GROUP BY c.id, c.name
     ORDER BY live_count DESC`
  );
  const [[{ total_live }]] = await pool.execute(
    `SELECT COUNT(*) as total_live FROM tp_users WHERE last_seen_at > NOW() - INTERVAL 15 MINUTE AND is_active = 1`
  );
  return { total_live, by_category: byCategory };
};

const adminGetReferralStats = async () => {
  const [leaderboard] = await pool.execute(
    `SELECT u.id, u.name, u.mobile, u.referral_code,
            COUNT(DISTINCT r.id) as total_referred,
            SUM(CASE WHEN r.profile_completed = 1 THEN 1 ELSE 0 END) as completed,
            COALESCE(rw.total_reward, 0) as total_reward_earned
     FROM tp_users u
     LEFT JOIN tp_users r ON r.referred_by = u.referral_code
     LEFT JOIN (SELECT user_id, SUM(amount) as total_reward FROM tp_referral_rewards GROUP BY user_id) rw ON rw.user_id = u.id
     WHERE u.referral_code IS NOT NULL
     GROUP BY u.id, u.name, u.mobile, u.referral_code, rw.total_reward
     HAVING total_referred > 0
     ORDER BY completed DESC, total_referred DESC
     LIMIT 100`
  );
  const [[{ total_referral_rewards }]] = await pool.execute(
    `SELECT COALESCE(SUM(amount), 0) as total_referral_rewards FROM tp_referral_rewards`
  );
  const [[{ total_users_referred }]] = await pool.execute(
    `SELECT COUNT(*) as total_users_referred FROM tp_users WHERE referred_by IS NOT NULL`
  );
  return { leaderboard, total_referral_rewards, total_users_referred };
};

module.exports = {
  getOrCreateReferralCode, applyReferralCode, checkAndRewardReferrer,
  getReferralStats, getLiveUsers, adminGetReferralStats,
};
