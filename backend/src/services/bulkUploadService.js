'use strict';
const { pool } = require('../config/database');

// Parse CSV text into question objects
const parseCSV = (text) => {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) throw new Error('CSV must have a header row and at least one question');

  const header = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/[^a-z_]/g, ''));
  const required = ['question_text', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_option'];
  for (const col of required) {
    if (!header.includes(col)) throw new Error(`Missing required column: ${col}`);
  }

  const questions = [];
  const errors = [];

  for (let i = 1; i < lines.length; i++) {
    // Respect quoted fields (simple parser)
    const cols = parseCSVLine(lines[i]);
    if (cols.length < required.length) { errors.push(`Row ${i + 1}: too few columns`); continue; }

    const row = {};
    header.forEach((h, idx) => { row[h] = (cols[idx] || '').trim(); });

    if (!row.question_text) { errors.push(`Row ${i + 1}: question_text is empty`); continue; }
    if (!['A', 'B', 'C', 'D'].includes(row.correct_option?.toUpperCase())) {
      errors.push(`Row ${i + 1}: correct_option must be A, B, C, or D`); continue;
    }

    questions.push({
      question_text: row.question_text,
      option_a: row.option_a,
      option_b: row.option_b,
      option_c: row.option_c || '',
      option_d: row.option_d || '',
      correct_option: row.correct_option.toUpperCase(),
      explanation: row.explanation || '',
      subject_name: row.subject || row.subject_name || '',
      difficulty: row.difficulty || 'medium',
    });
  }

  return { questions, errors };
};

const parseCSVLine = (line) => {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { inQuotes = !inQuotes; }
    else if (ch === ',' && !inQuotes) { result.push(current); current = ''; }
    else { current += ch; }
  }
  result.push(current);
  return result;
};

const createUploadLog = async (userId, filename, csvText) => {
  const { questions, errors } = parseCSV(csvText);
  const [result] = await pool.execute(
    `INSERT INTO tp_bulk_upload_logs (uploaded_by, filename, total_questions, status, questions_data)
     VALUES (?, ?, ?, 'pending', ?)`,
    [userId, filename, questions.length, JSON.stringify({ questions, errors })]
  );
  return { id: result.insertId, total_questions: questions.length, errors };
};

const getUploadLogs = async () => {
  const [rows] = await pool.execute(
    `SELECT l.id, l.filename, l.total_questions, l.status, l.reject_reason,
            l.created_at, l.reviewed_at,
            u.name AS uploaded_by_name, u.mobile AS uploaded_by_mobile
     FROM tp_bulk_upload_logs l
     JOIN tp_users u ON u.id = l.uploaded_by
     ORDER BY l.created_at DESC LIMIT 100`
  );
  return rows;
};

const getUploadLogById = async (id) => {
  const [rows] = await pool.execute(
    `SELECT l.*, u.name AS uploaded_by_name
     FROM tp_bulk_upload_logs l
     JOIN tp_users u ON u.id = l.uploaded_by
     WHERE l.id = ?`,
    [id]
  );
  if (!rows.length) throw new Error('Upload log not found');
  const log = rows[0];
  log.questions_data = typeof log.questions_data === 'string'
    ? JSON.parse(log.questions_data) : log.questions_data;
  return log;
};

const approveUpload = async (logId, reviewerId, categoryId, subjectId) => {
  const log = await getUploadLogById(logId);
  if (log.status !== 'pending') throw new Error('Upload already reviewed');

  const { questions } = log.questions_data;
  if (!questions?.length) throw new Error('No questions to import');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const q of questions) {
      await conn.execute(
        `INSERT INTO tp_questions
           (category_id, subject_id, question_text, option_a, option_b, option_c, option_d,
            correct_option, explanation, difficulty, source)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'bulk_upload')`,
        [categoryId, subjectId, q.question_text, q.option_a, q.option_b,
         q.option_c, q.option_d, q.correct_option, q.explanation, q.difficulty]
      );
    }
    await conn.execute(
      `UPDATE tp_bulk_upload_logs SET status='approved', reviewed_by=?, reviewed_at=NOW() WHERE id=?`,
      [reviewerId, logId]
    );
    await conn.commit();
    return { imported: questions.length };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
};

const rejectUpload = async (logId, reviewerId, reason) => {
  const log = await getUploadLogById(logId);
  if (log.status !== 'pending') throw new Error('Upload already reviewed');
  await pool.execute(
    `UPDATE tp_bulk_upload_logs SET status='rejected', reject_reason=?, reviewed_by=?, reviewed_at=NOW() WHERE id=?`,
    [reason || 'No reason provided', reviewerId, logId]
  );
};

module.exports = { createUploadLog, getUploadLogs, getUploadLogById, approveUpload, rejectUpload };
