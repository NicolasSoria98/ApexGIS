const jwt      = require('jsonwebtoken');
const env      = require('../config/env');
const AppError = require('../shared/errors/AppError');

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authorization token required', 401, 'TOKEN_REQUIRED'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, env.jwt.accessSecret);
    req.user = {
      id:       decoded.sub,
      email:    decoded.email,
      role:     decoded.role,
      clientId: decoded.clientId,
    };
    next();
  } catch (err) {
    // JsonWebTokenError and TokenExpiredError are handled by errorHandler middleware
    next(err);
  }
};

module.exports = authMiddleware;
