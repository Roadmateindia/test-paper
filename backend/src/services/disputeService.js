'use strict';
const { pool } = require('../config/database');

const createDispute = async (questionId, userId, userAnswer, explanation) => {
  const [result] = await pool.execute(
    `INSERT INTO tp_peer_paper_disputes (question_id, user_id, user_answer, explanation)
     VALUES (?, ?, ?, ?)`,
    [questionId, userId, userAnswer, explanation || '']
  );
  return { id: result.insertId };
};

const getQuestionDisputes = async (paperId) => {
  const [rows] = await pool.execute(
    `SELECT d.id, d.question_id, d.user_id, d.user_answer, d.explanation, d.status,
            d.created_at, u.name AS user_name, q.question_text
     FROM tp_peer_paper_disputes d
     JOIN tp_users u ON u.id = d.user_id
     JOIN tp_peer_paper_questions q ON q.id = d.question_id
     WHERE q.paper_id = ?
     ORDER BY d.created_at DESC`,
    [paperId]
  );
  return rows;
};

const resolveDispute = async (disputeId, resolverId, status) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.execute(
      `SELECT d.id, d.question_id, d.user_answer, q.paper_id
       FROM tp_peer_paper_disputes d
       JOIN tp_peer_paper_questions q ON q.id = d.question_id
       WHERE d.id = ?`,
      [disputeId]
    );
    if (!rows.length) throw new Error('Dispute not found');
    const dispute = rows[0];

    await conn.execute(
      `UPDATE tp_peer_paper_disputes SET status = ?, resolved_by = ?, resolved_at = NOW() WHERE id = ?`,
      [status, resolverId, disputeId]
    );

    if (status === 'accepted') {
      await conn.execute(
        `UPDATE tp_peer_paper_questions SET correct_option = ? WHERE id = ?`,
        [dispute.user_answer, dispute.question_id]
      );
    }

    await conn.commit();
    return { success: true };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
};

module.exports = { createDispute, getQuestionDisputes, resolveDispute };
