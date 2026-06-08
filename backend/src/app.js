const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const env          = require('./config/env');
const { pool }     = require('./config/database');
const requestLogger  = require('./middleware/requestLogger.middleware');
const errorHandler   = require('./middleware/errorHandler.middleware');

const app = express();

// ── Security headers ──────────────────────────────────────────────
app.use(helmet());

// ── CORS ──────────────────────────────────────────────────────────
app.use(cors({
  origin:         env.cors.origin,
  credentials:    true,
  methods:        ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── Body parsing ──────────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ── HTTP request logging ──────────────────────────────────────────
app.use(requestLogger);

// ── Health check ──────────────────────────────────────────────────
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      status:    'ok',
      db:        'connected',
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status:    'error',
      db:        'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

// ── Module routes ─────────────────────────────────────────────────
app.use('/api/auth',       require('./modules/auth/auth.routes'));
app.use('/api/users',      require('./modules/users/users.routes'));
app.use('/api/clients',    require('./modules/clients/clients.routes'));
app.use('/api/geography',  require('./modules/geography/geography.routes'));
app.use('/api/metrics',    require('./modules/metrics/metrics.routes'));
app.use('/api/simulation', require('./modules/simulation/simulation.routes'));

// ── 404 fallback ──────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// ── Global error handler (must be last middleware) ────────────────
app.use(errorHandler);

module.exports = app;
