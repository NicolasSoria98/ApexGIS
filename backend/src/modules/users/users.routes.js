const router    = require('express').Router();
const ctrl      = require('./users.controller');
const { createUserValidation, updateUserValidation } = require('./users.validation');
const auth      = require('../../middleware/auth.middleware');
const authorize = require('../../middleware/authorize.middleware');

// All users routes require authentication + ADMIN role
router.use(auth, authorize('ADMIN'));

router.get  ('/',            ctrl.getAll);
router.post ('/',            createUserValidation, ctrl.create);
router.get  ('/:id',         updateUserValidation, ctrl.getById);
router.put  ('/:id',         updateUserValidation, ctrl.update);
router.patch('/:id/status',  updateUserValidation, ctrl.toggleStatus);

module.exports = router;
