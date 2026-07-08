require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function runMigrations() {
  // Connect without specifying a database first so we can CREATE it
  const baseConn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD,
    multipleStatements: true,
  });

  const dbName = process.env.DB_NAME || 'ravindra';
  console.log(`📦 Connecting to database '${dbName}'...`);
  await baseConn.query(`USE \`${dbName}\``);

  // Create migrations tracking table
  await baseConn.query(`
    CREATE TABLE IF NOT EXISTS tp_migrations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      filename VARCHAR(255) UNIQUE NOT NULL,
      ran_at DATETIME DEFAULT NOW()
    )
  `);

  const migrationsDir = __dirname;
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const [rows] = await baseConn.query('SELECT id FROM tp_migrations WHERE filename = ?', [file]);
    if (rows.length > 0) {
      console.log(`⏭️  Skipping ${file} (already ran)`);
      continue;
    }
    console.log(`🔄 Running migration: ${file}`);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    // Split by semicolon, filter empty statements
    const statements = sql.split(';').map(s => s.trim()).filter(Boolean);
    for (const stmt of statements) {
      await baseConn.query(stmt);
    }
    await baseConn.query('INSERT INTO tp_migrations (filename) VALUES (?)', [file]);
    console.log(`✅ Completed: ${file}`);
  }

  console.log('\n🎉 All migrations complete!');
  await baseConn.end();
}

runMigrations().catch(err => {
  console.error('❌ Migration failed:', err.message);
  process.exit(1);
});
