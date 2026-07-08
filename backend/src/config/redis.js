// MySQL-backed cache — replaces the in-memory Map so state is shared across
// all Lambda instances instead of being siloed per container.
const { pool, query } = require('./database');

let tableReady = false;

const ensureTable = async () => {
  if (tableReady) return;
  // DDL must go through pool.query() (text protocol) — pool.execute() uses
  // prepared statements which MySQL does not support for CREATE TABLE.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tp_lambda_cache (
      cache_key   VARCHAR(255) PRIMARY KEY,
      cache_value TEXT         NOT NULL,
      expires_at  DATETIME(3)  NOT NULL,
      INDEX idx_expires (expires_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  tableReady = true;
};

// mysql2 prepared statements don't accept Date objects — format as a string.
const toMysqlDatetime = (ms) => new Date(ms).toISOString().slice(0, 23).replace('T', ' ');

const cacheSet = async (key, value, ttlSeconds) => {
  await ensureTable();
  const expiresAt = toMysqlDatetime(Date.now() + ttlSeconds * 1000);
  // Pass value/expiresAt twice: ON DUPLICATE KEY UPDATE adds extra ? placeholders
  // that the $N→? converter counts separately from the VALUES clause.
  await pool.execute(
    `INSERT INTO tp_lambda_cache (cache_key, cache_value, expires_at)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE cache_value = ?, expires_at = ?`,
    [key, value, expiresAt, value, expiresAt]
  );
};

const cacheGet = async (key) => {
  await ensureTable();
  const { rows } = await query(
    `SELECT cache_value FROM tp_lambda_cache WHERE cache_key = $1 AND expires_at > UTC_TIMESTAMP()`,
    [key]
  );
  return rows[0]?.cache_value ?? null;
};

const cacheDel = async (key) => {
  await ensureTable();
  await query(`DELETE FROM tp_lambda_cache WHERE cache_key = $1`, [key]);
};

// OTP helpers
const setOTP = async (mobile, otp) => {
  const ttl = parseInt(process.env.OTP_EXPIRY_MINUTES || 10) * 60;
  await cacheSet(`otp:${mobile}`, otp, ttl);
};
const getOTP = async (mobile) => cacheGet(`otp:${mobile}`);
const deleteOTP = async (mobile) => cacheDel(`otp:${mobile}`);

// Active test session helpers
const setActiveTest = async (userId, testData, ttlSeconds = 7200) => {
  await cacheSet(`active_test:${userId}`, JSON.stringify(testData), ttlSeconds);
};
const getActiveTest = async (userId) => {
  const data = await cacheGet(`active_test:${userId}`);
  return data ? JSON.parse(data) : null;
};
const deleteActiveTest = async (userId) => cacheDel(`active_test:${userId}`);

module.exports = {
  setOTP, getOTP, deleteOTP,
  setActiveTest, getActiveTest, deleteActiveTest,
};
