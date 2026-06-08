const router    = require('express').Router();
const ctrl      = require('./clients.controller');
const { createClientValidation, updateClientValidation } = require('./clients.validation');
const auth      = require('../../middleware/auth.middleware');
const authorize = require('../../middleware/authorize.middleware');

router.use(auth);

router.get ('/',           authorize('ADMIN', 'CLIENT_SUCCESS'), ctrl.getAll);
router.post('/',           authorize('ADMIN'), createClientValidation, ctrl.create);
router.get ('/:id',        authorize('ADMIN', 'CLIENT_SUCCESS'), updateClientValidation, ctrl.getById);
router.put ('/:id',        authorize('ADMIN'), updateClientValidation, ctrl.update);
router.patch('/:id/status', authorize('ADMIN'), updateClientValidation, ctrl.toggleStatus);

module.exports = router;
