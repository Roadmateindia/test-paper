'use strict';
const { pool } = require('../config/database');
const { creditCreator, getOrCreateWallet } = require('./walletService');

const listPapers = async ({ page = 1, limit = 20, search = '' } = {}) => {
  const offset = (page - 1) * limit;
  const like = `%${search}%`;
  const [rows] = await pool.execute(
    `SELECT p.id, p.title, p.description, p.subject, p.price, p.total_sales, p.questions_count,
            p.created_at, u.name AS creator_name
     FROM tp_market_papers p
     JOIN tp_users u ON u.id = p.creator_id
     WHERE p.status = 'published' AND (p.title LIKE ? OR p.subject LIKE ?)
     ORDER BY p.total_sales DESC, p.created_at DESC LIMIT ? OFFSET ?`,
    [like, like, limit, offset]
  );
  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM tp_market_papers WHERE status='published' AND (title LIKE ? OR subject LIKE ?)`,
    [like, like]
  );
  return { papers: rows, total };
};

const getMyPapers = async (userId) => {
  const [rows] = await pool.execute(
    `SELECT id, title, description, subject, price, is_published, status, admin_note, total_sales, questions_count, created_at
     FROM tp_market_papers WHERE creator_id = ? ORDER BY created_at DESC`,
    [userId]
  );
  return rows;
};

const getPurchasedPapers = async (userId) => {
  const [rows] = await pool.execute(
    `SELECT p.id, p.title, p.description, p.subject, p.questions_count,
            pur.created_at AS purchased_at, u.name AS creator_name
     FROM tp_market_purchases pur
     JOIN tp_market_papers p ON p.id = pur.paper_id
     JOIN tp_users u ON u.id = p.creator_id
     WHERE pur.buyer_id = ? ORDER BY pur.created_at DESC`,
    [userId]
  );
  return rows;
};

const getPaperById = async (id, userId = null) => {
  const [rows] = await pool.execute(
    `SELECT p.*, u.name AS creator_name FROM tp_market_papers p
     JOIN tp_users u ON u.id = p.creator_id WHERE p.id = ?`,
    [id]
  );
  if (!rows.length) throw new Error('Paper not found');
  const paper = rows[0];
  if (userId) {
    const [[{ owned }]] = await pool.execute(
      `SELECT COUNT(*) AS owned FROM tp_market_purchases WHERE buyer_id=? AND paper_id=?`,
      [userId, id]
    );
    paper.is_purchased = !!owned || paper.creator_id === userId || paper.price == 0;
    paper.is_creator = paper.creator_id === userId;
  }
  return paper;
};

const createPaper = async (userId, { title, description, subject, price }) => {
  const [result] = await pool.execute(
    `INSERT INTO tp_market_papers (creator_id, title, description, subject, price)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, title, description || '', subject || '', parseFloat(price) || 0]
  );
  return result.insertId;
};

const updatePaper = async (paperId, userId, fields) => {
  const [rows] = await pool.execute(`SELECT creator_id, is_published FROM tp_market_papers WHERE id=?`, [paperId]);
  if (!rows.length) throw new Error('Paper not found');
  if (rows[0].creator_id !== userId) throw new Error('Not your paper');
  const { title, description, subject, price } = fields;
  await pool.execute(
    `UPDATE tp_market_papers SET title=?, description=?, subject=?, price=? WHERE id=?`,
    [title, description || '', subject || '', parseFloat(price) || 0, paperId]
  );
};

const addQuestion = async (paperId, userId, q) => {
  const [rows] = await pool.execute(`SELECT creator_id FROM tp_market_papers WHERE id=?`, [paperId]);
  if (!rows.length) throw new Error('Paper not found');
  if (rows[0].creator_id !== userId) throw new Error('Not your paper');
  const [[{ maxOrder }]] = await pool.execute(
    `SELECT COALESCE(MAX(question_order),0) AS maxOrder FROM tp_market_paper_questions WHERE paper_id=?`, [paperId]
  );
  await pool.execute(
    `INSERT INTO tp_market_paper_questions
       (paper_id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation, question_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [paperId, q.question_text, q.option_a, q.option_b, q.option_c || '', q.option_d || '',
     q.correct_option.toUpperCase(), q.explanation || '', maxOrder + 1]
  );
  await pool.execute(
    `UPDATE tp_market_papers SET questions_count = questions_count + 1 WHERE id=?`, [paperId]
  );
};

const deleteQuestion = async (questionId, paperId, userId) => {
  const [rows] = await pool.execute(`SELECT creator_id FROM tp_market_papers WHERE id=?`, [paperId]);
  if (!rows.length || rows[0].creator_id !== userId) throw new Error('Not your paper');
  await pool.execute(`DELETE FROM tp_market_paper_questions WHERE id=? AND paper_id=?`, [questionId, paperId]);
  await pool.execute(`UPDATE tp_market_papers SET questions_count = GREATEST(questions_count-1,0) WHERE id=?`, [paperId]);
};

const publishPaper = async (paperId, userId) => {
  const [rows] = await pool.execute(
    `SELECT creator_id, questions_count, status FROM tp_market_papers WHERE id=?`, [paperId]
  );
  if (!rows.length) throw new Error('Paper not found');
  if (rows[0].creator_id !== userId) throw new Error('Not your paper');
  if (rows[0].questions_count < 1) throw new Error('Add at least one question before submitting');
  if (rows[0].status === 'pending') throw new Error('Already submitted for review');
  if (rows[0].status === 'published') throw new Error('Paper is already published');
  await pool.execute(`UPDATE tp_market_papers SET status='pending' WHERE id=?`, [paperId]);
};

const adminApprovePaper = async (paperId) => {
  const [rows] = await pool.execute(`SELECT id, status FROM tp_market_papers WHERE id=?`, [paperId]);
  if (!rows.length) throw new Error('Paper not found');
  await pool.execute(
    `UPDATE tp_market_papers SET status='published', is_published=1, admin_note=NULL WHERE id=?`,
    [paperId]
  );
};

const adminRejectPaper = async (paperId, note) => {
  const [rows] = await pool.execute(`SELECT id FROM tp_market_papers WHERE id=?`, [paperId]);
  if (!rows.length) throw new Error('Paper not found');
  await pool.execute(
    `UPDATE tp_market_papers SET status='rejected', is_published=0, admin_note=? WHERE id=?`,
    [note || null, paperId]
  );
};

const buyPaper = async (buyerId, paperId) => {
  const paper = await getPaperById(paperId, buyerId);
  if (!paper.is_published) throw new Error('Paper not available');
  if (paper.creator_id === buyerId) throw new Error('You cannot buy your own paper');

  const [[{ already }]] = await pool.execute(
    `SELECT COUNT(*) AS already FROM tp_market_purchases WHERE buyer_id=? AND paper_id=?`,
    [buyerId, paperId]
  );
  if (already) throw new Error('Already purchased');

  const price = parseFloat(paper.price);

  // For paid papers, verify buyer has enough wallet balance before opening transaction
  if (price > 0) {
    const buyerWallet = await getOrCreateWallet(buyerId);
    if (buyerWallet.balance < price) {
      throw new Error(`Insufficient wallet balance. You need ₹${price.toFixed(0)} but have ₹${buyerWallet.balance.toFixed(2)}. Ask admin to add funds to your wallet.`);
    }
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const commission = parseFloat((price * 0.70).toFixed(2));

    const [result] = await conn.execute(
      `INSERT INTO tp_market_purchases (buyer_id, paper_id, amount_paid, creator_commission)
       VALUES (?, ?, ?, ?)`,
      [buyerId, paperId, price, commission]
    );
    await conn.execute(`UPDATE tp_market_papers SET total_sales=total_sales+1 WHERE id=?`, [paperId]);

    if (price > 0) {
      // Deduct from buyer's wallet
      const buyerWallet = await getOrCreateWallet(buyerId, conn);
      const newBuyerBalance = parseFloat((buyerWallet.balance - price).toFixed(2));
      await conn.execute(
        `UPDATE tp_user_wallets SET balance=? WHERE user_id=?`,
        [newBuyerBalance, buyerId]
      );
      await conn.execute(
        `INSERT INTO tp_wallet_transactions (user_id, amount, type, category, reference_id, description, balance_after)
         VALUES (?, ?, 'debit', 'paper_purchase', ?, ?, ?)`,
        [buyerId, price, result.insertId, `Paper purchase: ${paper.title}`, newBuyerBalance]
      );
      // Credit creator (70%)
      await creditCreator(conn, paper.creator_id, result.insertId, price);
    }

    await conn.commit();
    return result.insertId;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
};

const getQuestionsForSolve = async (paperId, userId) => {
  const paper = await getPaperById(paperId, userId);
  if (!paper.is_purchased) throw new Error('Purchase this paper to access questions');
  const [questions] = await pool.execute(
    `SELECT id, question_text, option_a, option_b, option_c, option_d, question_order
     FROM tp_market_paper_questions WHERE paper_id=? ORDER BY question_order`,
    [paperId]
  );
  return { paper, questions };
};

const getQuestionsWithAnswers = async (paperId, userId) => {
  const paper = await getPaperById(paperId, userId);
  if (!paper.is_purchased) throw new Error('Purchase this paper to access questions');
  const [questions] = await pool.execute(
    `SELECT * FROM tp_market_paper_questions WHERE paper_id=? ORDER BY question_order`,
    [paperId]
  );
  return { paper, questions };
};

const submitAttempt = async (userId, paperId, answers) => {
  const [questions] = await pool.execute(
    `SELECT id, correct_option FROM tp_market_paper_questions WHERE paper_id=?`, [paperId]
  );
  let correct = 0;
  for (const q of questions) {
    if (answers[q.id]?.toUpperCase() === q.correct_option) correct++;
  }
  const score = questions.length ? parseFloat(((correct / questions.length) * 100).toFixed(2)) : 0;
  await pool.execute(
    `INSERT INTO tp_market_paper_attempts
       (paper_id, user_id, score, total_questions, correct_count, started_at, submitted_at, answers)
     VALUES (?, ?, ?, ?, ?, NOW(), NOW(), ?)
     ON DUPLICATE KEY UPDATE score=VALUES(score), correct_count=VALUES(correct_count),
       submitted_at=NOW(), answers=VALUES(answers)`,
    [paperId, userId, score, questions.length, correct, JSON.stringify(answers)]
  );
  return { score, correct, total: questions.length };
};

const adminGetPaperQuestions = async (paperId) => {
  const [rows] = await pool.execute(`SELECT * FROM tp_market_papers WHERE id=?`, [paperId]);
  if (!rows.length) throw new Error('Paper not found');
  const paper = rows[0];
  const [questions] = await pool.execute(
    `SELECT * FROM tp_market_paper_questions WHERE paper_id=? ORDER BY question_order`,
    [paperId]
  );
  return { paper, questions };
};

const adminListPapers = async ({ page = 1, limit = 20, status = '' } = {}) => {
  const offset = (page - 1) * limit;
  const where = status ? `WHERE p.status = ?` : '';
  const params = status ? [status, limit, offset] : [limit, offset];
  const [rows] = await pool.execute(
    `SELECT p.id, p.title, p.subject, p.price, p.status, p.admin_note,
            p.questions_count, p.total_sales, p.created_at,
            u.name AS creator_name, u.mobile AS creator_mobile
     FROM tp_market_papers p JOIN tp_users u ON u.id = p.creator_id
     ${where}
     ORDER BY FIELD(p.status,'pending','draft','rejected','published'), p.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
  const [[{ total }]] = await pool.execute(
    status
      ? `SELECT COUNT(*) AS total FROM tp_market_papers WHERE status=?`
      : `SELECT COUNT(*) AS total FROM tp_market_papers`,
    status ? [status] : []
  );
  return { papers: rows, total };
};

module.exports = {
  listPapers, getMyPapers, getPurchasedPapers, getPaperById,
  createPaper, updatePaper, addQuestion, deleteQuestion,
  publishPaper, buyPaper, getQuestionsForSolve, getQuestionsWithAnswers,
  submitAttempt, adminListPapers, adminApprovePaper, adminRejectPaper, adminGetPaperQuestions,
};
