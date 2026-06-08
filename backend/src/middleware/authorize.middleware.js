const AppError = require('../shared/errors/AppError');

/**
 * Role-based authorization middleware factory.
 *
 * Usage:
 *   router.get('/admin-only', authMiddleware, authorize('ADMIN'), controller.handler)
 *   router.get('/ops',        authMiddleware, authorize('ADMIN', 'CLIENT_SUCCESS'), handler)
 */
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required', 401, 'UNAUTHENTICATED'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(
        `Access denied. Required: ${allowedRoles.join(' | ')}`,
        403,
        'INSUFFICIENT_PERMISSIONS'
      )
    );
  }

  next();
};

module.exports = authorize;
