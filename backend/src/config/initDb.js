'use strict';
const { pool } = require('./database');
const logger = require('./logger');

let initialized = false;

const initDb = async () => {
  if (initialized) return;

  const ddls = [
    `CREATE TABLE IF NOT EXISTS tp_study_groups (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      invite_code VARCHAR(20) UNIQUE NOT NULL,
      created_by VARCHAR(36) NOT NULL,
      is_active TINYINT(1) DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS tp_group_members (
      id INT PRIMARY KEY AUTO_INCREMENT,
      group_id INT NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      role ENUM('admin', 'member') DEFAULT 'member',
      joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_group_user (group_id, user_id),
      INDEX idx_user_groups (user_id)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_study_logs (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id VARCHAR(36) NOT NULL,
      group_id INT,
      topic VARCHAR(255) NOT NULL,
      subject VARCHAR(255),
      subject_id VARCHAR(36) NULL,
      category_id VARCHAR(36) NULL,
      study_date DATE NOT NULL,
      notes TEXT,
      time_spent_minutes INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user_date (user_id, study_date),
      INDEX idx_group_date (group_id, study_date)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_peer_papers (
      id INT PRIMARY KEY AUTO_INCREMENT,
      group_id INT NOT NULL,
      created_by VARCHAR(36) NOT NULL,
      study_log_id INT,
      title VARCHAR(255) NOT NULL,
      topic VARCHAR(255) NOT NULL,
      status ENUM('draft', 'published') DEFAULT 'published',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_group (group_id),
      INDEX idx_creator (created_by)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_peer_paper_questions (
      id INT PRIMARY KEY AUTO_INCREMENT,
      paper_id INT NOT NULL,
      question_text TEXT NOT NULL,
      option_a VARCHAR(500) NOT NULL,
      option_b VARCHAR(500) NOT NULL,
      option_c VARCHAR(500),
      option_d VARCHAR(500),
      correct_option CHAR(1) NOT NULL,
      explanation TEXT,
      question_order INT DEFAULT 0,
      INDEX idx_paper (paper_id)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_peer_paper_assignments (
      id INT PRIMARY KEY AUTO_INCREMENT,
      paper_id INT NOT NULL,
      assigned_to VARCHAR(36) NOT NULL,
      assigned_by VARCHAR(36) NOT NULL,
      assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      due_date DATE,
      status ENUM('pending', 'in_progress', 'completed') DEFAULT 'pending',
      INDEX idx_assigned_to (assigned_to, status),
      INDEX idx_paper (paper_id)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_peer_paper_attempts (
      id INT PRIMARY KEY AUTO_INCREMENT,
      assignment_id INT NOT NULL UNIQUE,
      user_id VARCHAR(36) NOT NULL,
      score DECIMAL(5,2) DEFAULT 0,
      total_questions INT DEFAULT 0,
      correct_count INT DEFAULT 0,
      incorrect_count INT DEFAULT 0,
      started_at TIMESTAMP NULL,
      submitted_at TIMESTAMP NULL,
      time_taken_seconds INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS tp_peer_paper_answers (
      id INT PRIMARY KEY AUTO_INCREMENT,
      attempt_id INT NOT NULL,
      question_id INT NOT NULL,
      user_answer CHAR(1),
      is_correct TINYINT(1) DEFAULT 0,
      INDEX idx_attempt (attempt_id)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_revision_schedules (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id VARCHAR(36) NOT NULL,
      study_log_id INT NOT NULL,
      revision_type ENUM('7day', '30day', '90day') NOT NULL,
      scheduled_date DATE NOT NULL,
      scheduled_at DATETIME NULL,
      peer_paper_id INT NULL,
      status ENUM('pending', 'notified', 'completed') DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_revision (user_id, study_log_id, revision_type),
      INDEX idx_user_date (user_id, scheduled_date, status),
      INDEX idx_scheduled (scheduled_date, status),
      INDEX idx_scheduled_at (scheduled_at, status)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_notifications (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id VARCHAR(36) NOT NULL,
      type VARCHAR(50) NOT NULL,
      title VARCHAR(255) NOT NULL,
      body TEXT,
      data JSON,
      is_read TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user_unread (user_id, is_read, created_at)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_user_gamification (
      user_id VARCHAR(36) PRIMARY KEY,
      total_xp INT DEFAULT 0,
      level INT DEFAULT 1,
      study_streak INT DEFAULT 0,
      last_study_date DATE NULL,
      papers_created INT DEFAULT 0,
      papers_solved INT DEFAULT 0,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS tp_user_badges (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id VARCHAR(36) NOT NULL,
      badge_type VARCHAR(50) NOT NULL,
      earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_user_badge (user_id, badge_type),
      INDEX idx_user (user_id)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_group_messages (
      id INT PRIMARY KEY AUTO_INCREMENT,
      group_id INT NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_group_msg (group_id, id)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_direct_messages (
      id INT PRIMARY KEY AUTO_INCREMENT,
      from_id VARCHAR(36) NOT NULL,
      to_id VARCHAR(36) NOT NULL,
      message TEXT NOT NULL,
      is_read TINYINT(1) DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_dm_conv (from_id, to_id, id),
      INDEX idx_dm_unread (to_id, is_read)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_peer_paper_disputes (
      id INT PRIMARY KEY AUTO_INCREMENT,
      question_id INT NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      user_answer CHAR(1) NOT NULL,
      explanation TEXT,
      status ENUM('pending','accepted','rejected') DEFAULT 'pending',
      resolved_by VARCHAR(36) NULL,
      resolved_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_dispute_question (question_id),
      INDEX idx_dispute_user (user_id)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_group_notes (
      id INT PRIMARY KEY AUTO_INCREMENT,
      group_id INT NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      title VARCHAR(255) NOT NULL,
      content TEXT,
      image_data MEDIUMTEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_notes_group (group_id)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_user_requests (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id VARCHAR(36) NOT NULL,
      type ENUM('question','subject') NOT NULL,
      category_id VARCHAR(36) NULL,
      subject_id VARCHAR(36) NULL,
      topic VARCHAR(255) NULL,
      subject_name VARCHAR(255) NULL,
      message TEXT NOT NULL,
      status ENUM('pending','acknowledged','done','rejected') DEFAULT 'pending',
      admin_note TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_user_req (user_id, status),
      INDEX idx_status (status, created_at)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_peer_paper_answer_explanations (
      id INT PRIMARY KEY AUTO_INCREMENT,
      attempt_id INT NOT NULL,
      question_id INT NOT NULL,
      user_explanation TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_attempt_question (attempt_id, question_id),
      INDEX idx_attempt (attempt_id)
    )`,

    // ── Bulk upload logs ───────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS tp_bulk_upload_logs (
      id INT PRIMARY KEY AUTO_INCREMENT,
      uploaded_by VARCHAR(36) NOT NULL,
      filename VARCHAR(255),
      total_questions INT DEFAULT 0,
      status ENUM('pending','approved','rejected') DEFAULT 'pending',
      reject_reason TEXT,
      questions_data JSON,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      reviewed_at TIMESTAMP NULL,
      reviewed_by VARCHAR(36) NULL,
      INDEX idx_status (status, created_at)
    )`,

    // ── Subscriptions + promo codes ────────────────────────────────
    `CREATE TABLE IF NOT EXISTS tp_subscriptions (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id VARCHAR(36) NOT NULL UNIQUE,
      plan_type ENUM('lifetime') DEFAULT 'lifetime',
      status ENUM('active','expired') DEFAULT 'active',
      promo_code VARCHAR(50),
      amount_paid DECIMAL(10,2) DEFAULT 0,
      activated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user (user_id)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_promo_codes (
      id INT PRIMARY KEY AUTO_INCREMENT,
      code VARCHAR(50) NOT NULL UNIQUE,
      max_uses INT DEFAULT 1,
      uses INT DEFAULT 0,
      expires_at TIMESTAMP NULL,
      is_active TINYINT(1) DEFAULT 1,
      created_by VARCHAR(36),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    // ── Paper marketplace ──────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS tp_market_papers (
      id INT PRIMARY KEY AUTO_INCREMENT,
      creator_id VARCHAR(36) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      subject VARCHAR(100),
      price DECIMAL(10,2) DEFAULT 0,
      is_published TINYINT(1) DEFAULT 0,
      total_sales INT DEFAULT 0,
      questions_count INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_creator (creator_id),
      INDEX idx_published (is_published, created_at)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_market_paper_questions (
      id INT PRIMARY KEY AUTO_INCREMENT,
      paper_id INT NOT NULL,
      question_text TEXT NOT NULL,
      option_a VARCHAR(500) NOT NULL,
      option_b VARCHAR(500) NOT NULL,
      option_c VARCHAR(500),
      option_d VARCHAR(500),
      correct_option CHAR(1) NOT NULL,
      explanation TEXT,
      question_order INT DEFAULT 0,
      INDEX idx_paper (paper_id)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_market_purchases (
      id INT PRIMARY KEY AUTO_INCREMENT,
      buyer_id VARCHAR(36) NOT NULL,
      paper_id INT NOT NULL,
      amount_paid DECIMAL(10,2) NOT NULL,
      creator_commission DECIMAL(10,2) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_purchase (buyer_id, paper_id),
      INDEX idx_buyer (buyer_id),
      INDEX idx_paper (paper_id)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_market_paper_attempts (
      id INT PRIMARY KEY AUTO_INCREMENT,
      paper_id INT NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      score DECIMAL(5,2) DEFAULT 0,
      total_questions INT DEFAULT 0,
      correct_count INT DEFAULT 0,
      started_at TIMESTAMP NULL,
      submitted_at TIMESTAMP NULL,
      answers JSON,
      INDEX idx_user_paper (user_id, paper_id)
    )`,

    // ── Wallets ────────────────────────────────────────────────────
    `CREATE TABLE IF NOT EXISTS tp_user_wallets (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id VARCHAR(36) NOT NULL UNIQUE,
      balance DECIMAL(10,2) DEFAULT 0,
      total_earned DECIMAL(10,2) DEFAULT 0,
      total_withdrawn DECIMAL(10,2) DEFAULT 0,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS tp_wallet_transactions (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id VARCHAR(36) NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      type ENUM('credit','debit') NOT NULL,
      category ENUM('paper_sale','withdrawal','refund','bonus') NOT NULL,
      reference_id INT,
      description VARCHAR(255),
      balance_after DECIMAL(10,2) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user (user_id, created_at)
    )`,

    `CREATE TABLE IF NOT EXISTS tp_withdrawal_requests (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id VARCHAR(36) NOT NULL,
      amount DECIMAL(10,2) NOT NULL,
      upi_id VARCHAR(100),
      status ENUM('pending','paid','rejected') DEFAULT 'pending',
      admin_note TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      processed_at TIMESTAMP NULL,
      INDEX idx_user (user_id),
      INDEX idx_status (status, created_at)
    )`,
  ];

  for (const ddl of ddls) {
    await pool.query(ddl);
  }

  // Wallet transactions: expand category ENUM
  await pool.query(`ALTER TABLE tp_wallet_transactions MODIFY COLUMN category ENUM('paper_sale','withdrawal','refund','bonus','paper_purchase','admin_credit','subscription','referral') NOT NULL`).catch(() => {});

  // Referral rewards table
  await pool.query(`CREATE TABLE IF NOT EXISTS tp_referral_rewards (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id VARCHAR(36) NOT NULL,
    milestone INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_user_milestone (user_id, milestone),
    INDEX idx_user (user_id)
  )`);

  // Add referral columns to tp_users
  await pool.query(`ALTER TABLE tp_users ADD COLUMN IF NOT EXISTS referral_code VARCHAR(10) NULL`).catch(() => {});
  await pool.query(`ALTER TABLE tp_users ADD COLUMN IF NOT EXISTS referred_by VARCHAR(10) NULL`).catch(() => {});
  await pool.query(`ALTER TABLE tp_users ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMP NULL`).catch(() => {});
  await pool.query(`ALTER TABLE tp_users ADD UNIQUE INDEX IF NOT EXISTS idx_referral_code (referral_code)`).catch(() => {});

  // Market papers: add status + admin_note for approval flow
  await pool.query(`ALTER TABLE tp_market_papers ADD COLUMN IF NOT EXISTS status ENUM('draft','pending','published','rejected') DEFAULT 'draft'`).catch(() => {});
  await pool.query(`ALTER TABLE tp_market_papers ADD COLUMN IF NOT EXISTS admin_note TEXT NULL`).catch(() => {});
  // Sync existing published papers to status='published'
  await pool.query(`UPDATE tp_market_papers SET status='published' WHERE is_published=1 AND status='draft'`).catch(() => {});

  // Add is_admin to tp_users if missing (was absent from initial migration)
  await pool.query(`ALTER TABLE tp_users ADD COLUMN IF NOT EXISTS is_admin TINYINT(1) DEFAULT 0`).catch(() => {});
  // Add subject_id / category_id to study_logs if they don't exist yet
  await pool.query(`ALTER TABLE tp_study_logs ADD COLUMN IF NOT EXISTS subject_id VARCHAR(36) NULL`).catch(() => {});
  await pool.query(`ALTER TABLE tp_study_logs ADD COLUMN IF NOT EXISTS category_id VARCHAR(36) NULL`).catch(() => {});
  // Allow peer_papers.group_id to be NULL (for auto-generated revision papers without a group)
  await pool.query(`ALTER TABLE tp_peer_papers MODIFY COLUMN group_id INT NULL`).catch(() => {});
  // Add time_limit_minutes to peer_papers
  await pool.query(`ALTER TABLE tp_peer_papers ADD COLUMN IF NOT EXISTS time_limit_minutes INT NULL`).catch(() => {});

  // Migrate existing INT user_id columns to VARCHAR(36) — safe to run repeatedly
  const migrations = [
    `ALTER TABLE tp_study_groups MODIFY COLUMN created_by VARCHAR(36) NOT NULL`,
    `ALTER TABLE tp_group_members MODIFY COLUMN user_id VARCHAR(36) NOT NULL`,
    `ALTER TABLE tp_study_logs MODIFY COLUMN user_id VARCHAR(36) NOT NULL`,
    `ALTER TABLE tp_peer_papers MODIFY COLUMN created_by VARCHAR(36) NOT NULL`,
    `ALTER TABLE tp_peer_paper_assignments MODIFY COLUMN assigned_to VARCHAR(36) NOT NULL`,
    `ALTER TABLE tp_peer_paper_assignments MODIFY COLUMN assigned_by VARCHAR(36) NOT NULL`,
    `ALTER TABLE tp_peer_paper_attempts MODIFY COLUMN user_id VARCHAR(36) NOT NULL`,
    `ALTER TABLE tp_revision_schedules MODIFY COLUMN user_id VARCHAR(36) NOT NULL`,
    `ALTER TABLE tp_revision_schedules ADD COLUMN IF NOT EXISTS scheduled_at DATETIME NULL`,
    `ALTER TABLE tp_notifications MODIFY COLUMN user_id VARCHAR(36) NOT NULL`,
    `ALTER TABLE tp_user_gamification MODIFY COLUMN user_id VARCHAR(36) NOT NULL`,
    `ALTER TABLE tp_user_badges MODIFY COLUMN user_id VARCHAR(36) NOT NULL`,
  ];
  for (const sql of migrations) {
    await pool.query(sql).catch(() => {});
  }

  initialized = true;
  logger.info('Database tables initialized');
};

module.exports = { initDb };
