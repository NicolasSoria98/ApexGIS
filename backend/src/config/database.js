const { Pool } = require('pg');
const env    = require('./env');
const logger = require('../shared/utils/logger');

const pool = new Pool({
  host:                  env.db.host,
  port:                  env.db.port,
  database:              env.db.name,
  user:                  env.db.user,
  password:              env.db.password,
  min:                   env.db.poolMin,
  max:                   env.db.poolMax,
  idleTimeoutMillis:     30000,
  connectionTimeoutMillis: 2000,
  // Required for Supabase and other managed PostgreSQL providers
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error', { error: err.message });
});

const testConnection = async () => {
  const client = await pool.connect();
  try {
    const pgResult = await client.query('SELECT version()');
    const pgVersion = pgResult.rows[0].version.split(',')[0];

    // PostGIS check: graceful if the extension isn't enabled yet
    let postgisVersion = 'not enabled';
    try {
      const gisResult = await client.query('SELECT PostGIS_Version() AS v');
      postgisVersion = gisResult.rows[0].v.trim();
    } catch {
      // Extension will be enabled in migration 001
    }

    logger.info('PostgreSQL connected', { pg: pgVersion, postgis: postgisVersion });
  } finally {
    client.release();
  }
};

module.exports = { pool, testConnection };
