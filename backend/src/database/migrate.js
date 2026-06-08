require('dotenv').config();

const fs     = require('fs');
const path   = require('path');
const { pool } = require('../config/database');
const logger   = require('../shared/utils/logger');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

const run = async () => {
  const client = await pool.connect();
  try {
    // Tabla de control de migraciones — idempotente
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id         SERIAL       PRIMARY KEY,
        filename   VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
      )
    `);

    const { rows: applied } = await client.query('SELECT filename FROM _migrations ORDER BY filename');
    const appliedSet = new Set(applied.map((r) => r.filename));

    const files = fs.readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    let count = 0;

    for (const file of files) {
      if (appliedSet.has(file)) {
        logger.info(`[migrate] skip  ${file}`);
        continue;
      }

      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO _migrations (filename) VALUES ($1)', [file]);
        await client.query('COMMIT');
        logger.info(`[migrate] apply ${file}`);
        count++;
      } catch (err) {
        await client.query('ROLLBACK');
        throw new Error(`Migration "${file}" failed: ${err.message}`);
      }
    }

    if (count === 0) {
      logger.info('[migrate] All migrations already applied — nothing to do');
    } else {
      logger.info(`[migrate] Done — ${count} migration(s) applied`);
    }
  } finally {
    client.release();
    await pool.end();
  }
};

run().catch((err) => {
  logger.error('[migrate] Fatal error', { error: err.message });
  process.exit(1);
});
