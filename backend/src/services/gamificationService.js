'use strict';
const { pool } = require('../config/database');

const XP = {
  STUDY_LOG: 10,
  CREATE_PAPER: 20,
  QUESTION_BONUS: 2,  // per question in paper
  SOLVE_PAPER: 15,
  CORRECT_ANSWER: 1,
  REVISION_COMPLETE: 25,
};

const BADGE_RULES = [
  { type: 'first_study', title: 'First Step', check: (g) => g.study_streak >= 1 },
  { type: 'streak_3', title: '3-Day Streak', check: (g) => g.study_streak >= 3 },
  { type: 'streak_7', title: '7-Day Streak Master', check: (g) => g.study_streak >= 7 },
  { type: 'streak_30', title: '30-Day Consistency', check: (g) => g.study_streak >= 30 },
  { type: 'first_paper', title: 'Paper Creator', check: (g) => g.papers_created >= 1 },
  { type: 'papers_5', title: 'Question Master', check: (g) => g.papers_created >= 5 },
  { type: 'solver_1', title: 'First Solve', check: (g) => g.papers_solved >= 1 },
  { type: 'solver_10', title: 'Problem Solver', check: (g) => g.papers_solved >= 10 },
  { type: 'xp_100', title: 'Rising Star', check: (g) => g.total_xp >= 100 },
  { type: 'xp_500', title: 'Knowledge Champion', check: (g) => g.total_xp >= 500 },
];

const getLevel = (xp) => {
  if (xp < 50) return 1;
  if (xp < 150) return 2;
  if (xp < 350) return 3;
  if (xp < 700) return 4;
  if (xp < 1200) return 5;
  if (xp < 2000) return 6;
  if (xp < 3000) return 7;
  if (xp < 4500) return 8;
  if (xp < 6500) return 9;
  return 10;
};

const ensureGameRow = async (userId) => {
  await pool.execute(
    `INSERT IGNORE INTO tp_user_gamification (user_id) VALUES (?)`,
    [userId]
  );
};

const getGameStats = async (userId) => {
  await ensureGameRow(userId);
  const [rows] = await pool.execute(
    `SELECT * FROM tp_user_gamification WHERE user_id = ?`,
    [userId]
  );
  return rows[0];
};

const awardXP = async (userId, amount, meta = {}) => {
  await ensureGameRow(userId);
  const [rows] = await pool.execute(
    `SELECT total_xp FROM tp_user_gamification WHERE user_id = ?`,
    [userId]
  );
  const newXP = (rows[0]?.total_xp || 0) + amount;
  const newLevel = getLevel(newXP);

  await pool.execute(
    `UPDATE tp_user_gamification SET total_xp = ?, level = ? WHERE user_id = ?`,
    [newXP, newLevel, userId]
  );

  await checkAndAwardBadges(userId);
};

const recordStudy = async (userId, studyDate) => {
  await ensureGameRow(userId);
  const [rows] = await pool.execute(
    `SELECT study_streak, last_study_date FROM tp_user_gamification WHERE user_id = ?`,
    [userId]
  );
  const { study_streak, last_study_date } = rows[0];

  const today = studyDate || new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  let newStreak = 1;
  if (last_study_date === yesterday) {
    newStreak = study_streak + 1;
  } else if (last_study_date === today) {
    newStreak = study_streak; // Already logged today
  }

  await pool.execute(
    `UPDATE tp_user_gamification SET study_streak = ?, last_study_date = ? WHERE user_id = ?`,
    [newStreak, today, userId]
  );

  await awardXP(userId, XP.STUDY_LOG);
  await checkAndAwardBadges(userId);
};

const recordPaperCreated = async (userId, questionCount) => {
  await ensureGameRow(userId);
  await pool.execute(
    `UPDATE tp_user_gamification SET papers_created = papers_created + 1 WHERE user_id = ?`,
    [userId]
  );
  await awardXP(userId, XP.CREATE_PAPER + questionCount * XP.QUESTION_BONUS);
};

const recordPaperSolved = async (userId, correctCount) => {
  await ensureGameRow(userId);
  await pool.execute(
    `UPDATE tp_user_gamification SET papers_solved = papers_solved + 1 WHERE user_id = ?`,
    [userId]
  );
  await awardXP(userId, XP.SOLVE_PAPER + correctCount * XP.CORRECT_ANSWER);
};

const checkAndAwardBadges = async (userId) => {
  const stats = await getGameStats(userId);
  const [existingBadges] = await pool.execute(
    `SELECT badge_type FROM tp_user_badges WHERE user_id = ?`,
    [userId]
  );
  const earned = new Set(existingBadges.map((b) => b.badge_type));

  for (const rule of BADGE_RULES) {
    if (!earned.has(rule.type) && rule.check(stats)) {
      await pool.execute(
        `INSERT IGNORE INTO tp_user_badges (user_id, badge_type) VALUES (?, ?)`,
        [userId, rule.type]
      );
    }
  }
};

const getBadges = async (userId) => {
  const [rows] = await pool.execute(
    `SELECT badge_type, earned_at FROM tp_user_badges WHERE user_id = ? ORDER BY earned_at DESC`,
    [userId]
  );
  return rows;
};

module.exports = { getGameStats, awardXP, recordStudy, recordPaperCreated, recordPaperSolved, getBadges, getLevel };
