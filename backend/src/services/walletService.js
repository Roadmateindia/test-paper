'use strict';
const { pool } = require('../config/database');

const CREATOR_COMMISSION = 0.70; // 70% to creator

const parseWallet = (w) => ({
  ...w,
  balance: parseFloat(w.balance) || 0,
  total_earned: parseFloat(w.total_earned) || 0,
  total_withdrawn: parseFloat(w.total_withdrawn) || 0,
});

const getOrCreateWallet = async (userId, conn = pool) => {
  const execute = conn.execute ? conn.execute.bind(conn) : pool.execute.bind(pool);
  const [rows] = await execute(`SELECT * FROM tp_user_wallets WHERE user_id = ?`, [userId]);
  if (rows.length) return parseWallet(rows[0]);
  await execute(`INSERT IGNORE INTO tp_user_wallets (user_id, balance, total_earned, total_withdrawn) VALUES (?, 0, 0, 0)`, [userId]);
  const [fresh] = await execute(`SELECT * FROM tp_user_wallets WHERE user_id = ?`, [userId]);
  return parseWallet(fresh[0]);
};

const getWallet = async (userId) => {
  const wallet = await getOrCreateWallet(userId);
  const [txns] = await pool.execute(
    `SELECT * FROM tp_wallet_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
    [userId]
  );
  const [withdrawals] = await pool.execute(
    `SELECT * FROM tp_withdrawal_requests WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`,
    [userId]
  );
  return { wallet, transactions: txns, withdrawals };
};

// Called inside a transaction when a paper is purchased
const creditCreator = async (conn, creatorId, purchaseId, grossAmount) => {
  const commission = parseFloat((grossAmount * CREATOR_COMMISSION).toFixed(2));
  const wallet = await getOrCreateWallet(creatorId, conn);
  const newBalance = parseFloat((wallet.balance + commission).toFixed(2));
  await conn.execute(
    `UPDATE tp_user_wallets SET balance=?, total_earned=total_earned+? WHERE user_id=?`,
    [newBalance, commission, creatorId]
  );
  await conn.execute(
    `INSERT INTO tp_wallet_transactions (user_id, amount, type, category, reference_id, description, balance_after)
     VALUES (?, ?, 'credit', 'paper_sale', ?, 'Paper sale commission (70%)', ?)`,
    [creatorId, commission, purchaseId, newBalance]
  );
  return commission;
};

const requestWithdrawal = async (userId, amount, upiId) => {
  const wallet = await getOrCreateWallet(userId);
  if (wallet.balance < amount) throw new Error('Insufficient wallet balance');
  if (amount < 10) throw new Error('Minimum withdrawal is ₹10');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.execute(
      `INSERT INTO tp_withdrawal_requests (user_id, amount, upi_id) VALUES (?, ?, ?)`,
      [userId, amount, upiId]
    );
    const newBalance = parseFloat((wallet.balance - amount).toFixed(2));
    await conn.execute(
      `UPDATE tp_user_wallets SET balance=?, total_withdrawn=total_withdrawn+? WHERE user_id=?`,
      [newBalance, amount, userId]
    );
    await conn.execute(
      `INSERT INTO tp_wallet_transactions (user_id, amount, type, category, reference_id, description, balance_after)
       VALUES (?, ?, 'debit', 'withdrawal', ?, 'Withdrawal request', ?)`,
      [userId, amount, result.insertId, newBalance]
    );
    await conn.commit();
    return result.insertId;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
};

const listWithdrawals = async ({ status = null, page = 1, limit = 20 } = {}) => {
  const offset = (page - 1) * limit;
  const where = status ? `WHERE w.status = '${status}'` : '';
  const [rows] = await pool.execute(
    `SELECT w.*, u.name, u.mobile FROM tp_withdrawal_requests w
     JOIN tp_users u ON u.id = w.user_id
     ${where} ORDER BY w.created_at DESC LIMIT ? OFFSET ?`,
    [limit, offset]
  );
  return rows;
};

const processWithdrawal = async (withdrawalId, adminId, approved, note = '') => {
  const [rows] = await pool.execute(`SELECT * FROM tp_withdrawal_requests WHERE id=?`, [withdrawalId]);
  if (!rows.length) throw new Error('Withdrawal not found');
  const req = rows[0];
  if (req.status !== 'pending') throw new Error('Already processed');

  if (!approved) {
    // Refund the balance
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.execute(
        `UPDATE tp_withdrawal_requests SET status='rejected', admin_note=?, processed_at=NOW() WHERE id=?`,
        [note, withdrawalId]
      );
      const wallet = await getOrCreateWallet(req.user_id, conn);
      const newBalance = parseFloat((wallet.balance + req.amount).toFixed(2));
      await conn.execute(
        `UPDATE tp_user_wallets SET balance=?, total_withdrawn=total_withdrawn-? WHERE user_id=?`,
        [newBalance, req.amount, req.user_id]
      );
      await conn.execute(
        `INSERT INTO tp_wallet_transactions (user_id, amount, type, category, reference_id, description, balance_after)
         VALUES (?, ?, 'credit', 'refund', ?, 'Withdrawal rejected — amount refunded', ?)`,
        [req.user_id, req.amount, withdrawalId, newBalance]
      );
      await conn.commit();
    } catch (e) { await conn.rollback(); throw e; }
    finally { conn.release(); }
  } else {
    await pool.execute(
      `UPDATE tp_withdrawal_requests SET status='paid', admin_note=?, processed_at=NOW() WHERE id=?`,
      [note, withdrawalId]
    );
  }
};

const adminCreditWallet = async (userId, amount, description = 'Admin credit') => {
  amount = parseFloat(amount);
  if (!amount || amount <= 0) throw new Error('Amount must be positive');
  const wallet = await getOrCreateWallet(userId);
  const newBalance = parseFloat((wallet.balance + amount).toFixed(2));
  await pool.execute(
    `UPDATE tp_user_wallets SET balance=?, total_earned=total_earned+? WHERE user_id=?`,
    [newBalance, amount, userId]
  );
  await pool.execute(
    `INSERT INTO tp_wallet_transactions (user_id, amount, type, category, description, balance_after)
     VALUES (?, ?, 'credit', 'admin_credit', ?, ?)`,
    [userId, amount, description, newBalance]
  );
  return newBalance;
};

const creditReferralReward = async (userId, amount, description) => {
  amount = parseFloat(amount);
  const wallet = await getOrCreateWallet(userId);
  const newBalance = parseFloat((wallet.balance + amount).toFixed(2));
  await pool.execute(
    `UPDATE tp_user_wallets SET balance=?, total_earned=total_earned+? WHERE user_id=?`,
    [newBalance, amount, userId]
  );
  await pool.execute(
    `INSERT INTO tp_wallet_transactions (user_id, amount, type, category, description, balance_after)
     VALUES (?, ?, 'credit', 'referral', ?, ?)`,
    [userId, amount, description, newBalance]
  );
  return newBalance;
};

module.exports = { getWallet, creditCreator, adminCreditWallet, creditReferralReward, requestWithdrawal, listWithdrawals, processWithdrawal, getOrCreateWallet, CREATOR_COMMISSION };
