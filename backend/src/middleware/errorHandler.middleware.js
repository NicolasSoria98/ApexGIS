const logger   = require('../shared/utils/logger');
const AppError = require('../shared/errors/AppError');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // ── Operational errors (AppError) — safe to expose ───────────────
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.code && { code: err.code }),
    });
  }

  // ── PostgreSQL constraint errors ──────────────────────────────────
  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      message: 'Resource already exists',
      code:    'DUPLICATE_ENTRY',
    });
  }

  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      message: 'Referenced resource not found',
      code:    'FOREIGN_KEY_VIOLATION',
    });
  }

  // ── JWT errors ────────────────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token',
      code:    'INVALID_TOKEN',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired',
      code:    'TOKEN_EXPIRED',
    });
  }

  // ── Validation errors (express-validator) ─────────────────────────
  if (err.type === 'validation') {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      code:    'VALIDATION_ERROR',
      errors:  err.errors,
    });
  }

  // ── Unknown errors — never leak internals to client ───────────────
  logger.error('Unhandled error', {
    message: err.message,
    stack:   err.stack,
    path:    req.path,
    method:  req.method,
  });

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
};

module.exports = errorHandler;
