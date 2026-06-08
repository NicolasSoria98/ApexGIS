const router     = require('express').Router();
const controller = require('./auth.controller');
const { loginValidation, refreshValidation } = require('./auth.validation');
const authMiddleware = require('../../middleware/auth.middleware');

// ── Public ────────────────────────────────────────────────────────
router.post('/login',   loginValidation,   controller.login);
router.post('/refresh', refreshValidation, controller.refresh);
router.post('/logout',  controller.logout);

// ── Protected ─────────────────────────────────────────────────────
router.get('/me', authMiddleware, controller.me);

module.exports = router;
