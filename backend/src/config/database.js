const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || '82.112.235.7',
  port: parseInt(process.env.DB_PORT) || 3306,
  database: process.env.DB_NAME || 'ravindra',
  user: process.env.DB_USER || 'ravindra',
  password: process.env.DB_PASSWORD || 'Roadmate@2025',
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT || '5'),
  queueLimit: 0,
  enableKeepAlive: true,
  timezone: '+00:00',
});

pool.on('connection', () => {
  console.log('✅ MySQL connected');
});

// Converts PostgreSQL-style $1,$2 params to MySQL ? and executes
const query = async (sql, params = []) => {
  const convertedSql = sql.replace(/\$(\d+)/g, '?');
  try {
    const [result] = await pool.execute(convertedSql, params);
    if (Array.isArray(result)) {
      return { rows: result, rowCount: result.length };
    }
    return { rows: [], rowCount: result.affectedRows, insertId: result.insertId };
  } catch (err) {
    throw err;
  }
};

// Returns a connection with pg-compatible transaction interface
const getClient = async () => {
  const conn = await pool.getConnection();
  return {
    query: async (sql, params = []) => {
      const trimmed = sql.trim().toUpperCase();
      if (trimmed === 'BEGIN') { await conn.beginTransaction(); return { rows: [] }; }
      if (trimmed === 'COMMIT') { await conn.commit(); return { rows: [] }; }
      if (trimmed === 'ROLLBACK') { await conn.rollback(); return { rows: [] }; }
      const convertedSql = sql.replace(/\$(\d+)/g, '?');
      const [result] = await conn.execute(convertedSql, params);
      if (Array.isArray(result)) {
        return { rows: result, rowCount: result.length };
      }
      return { rows: [], rowCount: result.affectedRows, insertId: result.insertId };
    },
    release: () => conn.release(),
  };
};

module.exports = { query, getClient, pool };
