'use strict';
const { pool } = require('../config/database');
const { getOrCreateWallet } = require('./walletService');

const SUBSCRIPTION_PRICE = 100;

const getStatus = async (userId) => {
  const [rows] = await pool.execute(
    `SELECT * FROM tp_subscriptions WHERE user_id = ?`, [userId]
  );
  return rows[0] || null;
};

const hasActiveSubscription = async (userId) => {
  const sub = await getStatus(userId);
  return sub?.status === 'active';
};

const activateWithPromo = async (userId, code) => {
  const [codes] = await pool.execute(
    `SELECT * FROM tp_promo_codes WHERE code = ? AND is_active = 1
     AND (expires_at IS NULL OR expires_at > NOW())
     AND (max_uses = -1 OR uses < max_uses)`,
    [code.toUpperCase()]
  );
  if (!codes.length) throw new Error('Invalid or expired promo code');
  const promo = codes[0];

  // Check if already subscribed
  const existing = await getStatus(userId);
  if (existing?.status === 'active') throw new Error('You already have an active subscription');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    if (existing) {
      await conn.execute(
        `UPDATE tp_subscriptions SET status='active', promo_code=?, amount_paid=0, activated_at=NOW()
         WHERE user_id=?`, [promo.code, userId]
      );
    } else {
      await conn.execute(
        `INSERT INTO tp_subscriptions (user_id, plan_type, status, promo_code, amount_paid)
         VALUES (?, 'lifetime', 'active', ?, 0)`, [userId, promo.code]
      );
    }
    await conn.execute(
      `UPDATE tp_promo_codes SET uses = uses + 1 WHERE id = ?`, [promo.id]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
};

// Admin: create promo code
const createPromoCode = async (adminId, { code, max_uses = 1, expires_at = null }) => {
  const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (normalized.length < 4) throw new Error('Code must be at least 4 characters');
  await pool.execute(
    `INSERT INTO tp_promo_codes (code, max_uses, expires_at, created_by) VALUES (?, ?, ?, ?)`,
    [normalized, max_uses, expires_at || null, adminId]
  );
  return normalized;
};

const listPromoCodes = async () => {
  const [rows] = await pool.execute(
    `SELECT p.*, u.name AS created_by_name
     FROM tp_promo_codes p
     LEFT JOIN tp_users u ON u.id = p.created_by
     ORDER BY p.created_at DESC`
  );
  return rows;
};

const deactivatePromoCode = async (id) => {
  await pool.execute(`UPDATE tp_promo_codes SET is_active = 0 WHERE id = ?`, [id]);
};

const listSubscriptions = async ({ page = 1, limit = 20 } = {}) => {
  const offset = (page - 1) * limit;
  const [rows] = await pool.execute(
    `SELECT s.*, u.name, u.mobile
     FROM tp_subscriptions s
     JOIN tp_users u ON u.id = s.user_id
     ORDER BY s.activated_at DESC LIMIT ? OFFSET ?`,
    [limit, offset]
  );
  const [[{ total }]] = await pool.execute(`SELECT COUNT(*) AS total FROM tp_subscriptions`);
  return { subscriptions: rows, total };
};

const activateWithWallet = async (userId) => {
  const existing = await getStatus(userId);
  if (existing?.status === 'active') throw new Error('You already have an active subscription');

  const wallet = await getOrCreateWallet(userId);
  if (wallet.balance < SUBSCRIPTION_PRICE) {
    throw new Error(`Insufficient wallet balance. You need ₹${SUBSCRIPTION_PRICE} but have ₹${wallet.balance.toFixed(2)}`);
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const newBalance = parseFloat((wallet.balance - SUBSCRIPTION_PRICE).toFixed(2));
    await conn.execute(
      `UPDATE tp_user_wallets SET balance=? WHERE user_id=?`,
      [newBalance, userId]
    );
    await conn.execute(
      `INSERT INTO tp_wallet_transactions (user_id, amount, type, category, description, balance_after)
       VALUES (?, ?, 'debit', 'subscription', 'Subscription payment — lifetime access', ?)`,
      [userId, SUBSCRIPTION_PRICE, newBalance]
    );
    if (existing) {
      await conn.execute(
        `UPDATE tp_subscriptions SET status='active', amount_paid=?, promo_code=NULL, activated_at=NOW() WHERE user_id=?`,
        [SUBSCRIPTION_PRICE, userId]
      );
    } else {
      await conn.execute(
        `INSERT INTO tp_subscriptions (user_id, plan_type, status, amount_paid) VALUES (?, 'lifetime', 'active', ?)`,
        [userId, SUBSCRIPTION_PRICE]
      );
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
};

module.exports = { getStatus, hasActiveSubscription, activateWithPromo, activateWithWallet, createPromoCode, listPromoCodes, deactivatePromoCode, listSubscriptions };
