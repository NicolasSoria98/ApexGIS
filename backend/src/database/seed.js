require('dotenv').config();

const fs     = require('fs');
const path   = require('path');
const { pool } = require('../config/database');
const logger   = require('../shared/utils/logger');

const SEEDS_DIR = path.join(__dirname, 'seeds');

const run = async () => {
  const client = await pool.connect();
  try {
    const files = fs.readdirSync(SEEDS_DIR)
      .filter((f) => f.endsWith('.js'))
      .sort();

    for (const file of files) {
      logger.info(`[seed] running ${file}`);
      const seedFn = require(path.join(SEEDS_DIR, file));
      await seedFn(client);
    }

    logger.info('[seed] All seeds completed successfully');
  } catch (err) {
    logger.error('[seed] Fatal error', { error: err.message, stack: err.stack });
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
};

run().catch(() => process.exit(1));
