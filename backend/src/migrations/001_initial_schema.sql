-- ============================================================
-- TestPrep Platform - MySQL Database Schema (no FK constraints)
-- ============================================================

CREATE TABLE IF NOT EXISTS tp_institutes (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  address TEXT,
  contact_mobile VARCHAR(15),
  contact_email VARCHAR(255),
  is_active TINYINT(1) DEFAULT 1,
  created_at DATETIME DEFAULT NOW(),
  updated_at DATETIME DEFAULT NOW() ON UPDATE NOW()
);

CREATE TABLE IF NOT EXISTS tp_categories (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  icon_url VARCHAR(500),
  is_active TINYINT(1) DEFAULT 1,
  sort_order INT DEFAULT 0,
  created_at DATETIME DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tp_subjects (
  id CHAR(36) PRIMARY KEY,
  category_id CHAR(36),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  is_active TINYINT(1) DEFAULT 1,
  created_at DATETIME DEFAULT NOW(),
  UNIQUE KEY unique_cat_slug (category_id, slug),
  INDEX idx_subjects_category (category_id)
);

CREATE TABLE IF NOT EXISTS tp_users (
  id CHAR(36) PRIMARY KEY,
  mobile VARCHAR(15) UNIQUE NOT NULL,
  name VARCHAR(255),
  email VARCHAR(255),
  category_id CHAR(36),
  institute_id CHAR(36),
  is_active TINYINT(1) DEFAULT 1,
  is_verified TINYINT(1) DEFAULT 0,
  is_admin TINYINT(1) DEFAULT 0,
  profile_completed TINYINT(1) DEFAULT 0,
  last_login_at DATETIME,
  created_at DATETIME DEFAULT NOW(),
  updated_at DATETIME DEFAULT NOW() ON UPDATE NOW(),
  INDEX idx_users_category (category_id),
  INDEX idx_users_institute (institute_id)
);

CREATE TABLE IF NOT EXISTS tp_questions (
  id CHAR(36) PRIMARY KEY,
  category_id CHAR(36),
  subject_id CHAR(36),
  question_text TEXT NOT NULL,
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  option_c TEXT NOT NULL,
  option_d TEXT NOT NULL,
  correct_option CHAR(1) NOT NULL,
  explanation TEXT,
  difficulty VARCHAR(20) DEFAULT 'medium',
  tags JSON,
  is_active TINYINT(1) DEFAULT 1,
  source VARCHAR(255),
  created_at DATETIME DEFAULT NOW(),
  updated_at DATETIME DEFAULT NOW() ON UPDATE NOW(),
  INDEX idx_questions_category (category_id),
  INDEX idx_questions_subject (subject_id),
  INDEX idx_questions_difficulty (difficulty),
  INDEX idx_questions_active (is_active)
);

CREATE TABLE IF NOT EXISTS tp_tests (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36),
  category_id CHAR(36),
  subject_id CHAR(36),
  title VARCHAR(255),
  total_questions INT NOT NULL,
  time_limit_minutes INT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  started_at DATETIME,
  submitted_at DATETIME,
  expires_at DATETIME,
  created_at DATETIME DEFAULT NOW(),
  INDEX idx_tests_user (user_id),
  INDEX idx_tests_status (status),
  INDEX idx_tests_user_status (user_id, status)
);

CREATE TABLE IF NOT EXISTS tp_test_questions (
  id CHAR(36) PRIMARY KEY,
  test_id CHAR(36),
  question_id CHAR(36),
  question_order INT NOT NULL,
  user_answer CHAR(1),
  is_correct TINYINT(1),
  time_taken_seconds INT,
  answered_at DATETIME,
  UNIQUE KEY unique_test_question (test_id, question_id),
  INDEX idx_test_questions_test (test_id)
);

CREATE TABLE IF NOT EXISTS tp_test_results (
  id CHAR(36) PRIMARY KEY,
  test_id CHAR(36) UNIQUE,
  user_id CHAR(36),
  total_questions INT NOT NULL,
  attempted INT NOT NULL DEFAULT 0,
  correct INT NOT NULL DEFAULT 0,
  incorrect INT NOT NULL DEFAULT 0,
  skipped INT NOT NULL DEFAULT 0,
  score DECIMAL(5,2) NOT NULL DEFAULT 0,
  time_taken_seconds INT,
  created_at DATETIME DEFAULT NOW(),
  INDEX idx_results_user (user_id),
  INDEX idx_results_test (test_id)
);

CREATE TABLE IF NOT EXISTS tp_user_question_history (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36),
  question_id CHAR(36),
  test_id CHAR(36),
  seen_at DATETIME DEFAULT NOW(),
  UNIQUE KEY unique_user_question (user_id, question_id),
  INDEX idx_uqh_user (user_id)
);

CREATE TABLE IF NOT EXISTS tp_otp_logs (
  id CHAR(36) PRIMARY KEY,
  mobile VARCHAR(15) NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  purpose VARCHAR(50) DEFAULT 'login',
  ip_address VARCHAR(45),
  is_verified TINYINT(1) DEFAULT 0,
  created_at DATETIME DEFAULT NOW(),
  expires_at DATETIME NOT NULL,
  INDEX idx_otp_logs_mobile (mobile)
);
