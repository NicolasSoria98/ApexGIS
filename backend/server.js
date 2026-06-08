require('dotenv').config();

const app               = require('./src/app');
const { testConnection } = require('./src/config/database');
const logger            = require('./src/shared/utils/logger');
const env               = require('./src/config/env');

const start = async () => {
  try {
    // Verify PostgreSQL + PostGIS connectivity before accepting traffic
    await testConnection();

    app.listen(env.server.port, () => {
      logger.info('ApexGIS Backend started', {
        port:   env.server.port,
        env:    env.server.nodeEnv,
        health: `http://localhost:${env.server.port}/api/health`,
      });
    });
  } catch (err) {
    logger.error('Server startup failed', { error: err.message, stack: err.stack });
    process.exit(1);
  }
};

start();
