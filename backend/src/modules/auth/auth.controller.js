const { validationResult } = require('express-validator');
const authService = require('./auth.service');
const { success, noContent } = require('../../shared/utils/response');

const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({
        success: false,
        message: 'Validation failed',
        code:    'VALIDATION_ERROR',
        errors:  errors.array(),
      });
    }

    const { email, password } = req.body;
    const result = await authService.login(email, password);
    return success(res, result, 200, 'Login successful');
  } catch (err) {
    next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({
        success: false,
        message: 'Validation failed',
        code:    'VALIDATION_ERROR',
        errors:  errors.array(),
      });
    }

    const result = await authService.refresh(req.body.refreshToken);
    return success(res, result, 200, 'Token refreshed');
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logout(req.body.refreshToken);
    return noContent(res);
  } catch (err) {
    next(err);
  }
};

// GET /auth/me — requires authMiddleware
const me = async (req, res, next) => {
  try {
    return success(res, req.user);
  } catch (err) {
    next(err);
  }
};

module.exports = { login, refresh, logout, me };
