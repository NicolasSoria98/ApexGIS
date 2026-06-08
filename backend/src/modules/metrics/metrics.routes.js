const router    = require('express').Router();
const ctrl      = require('./metrics.controller');
const { metricsQueryValidation, createMetricValidation } = require('./metrics.validation');
const auth      = require('../../middleware/auth.middleware');
const authorize = require('../../middleware/authorize.middleware');

router.use(auth, authorize('ADMIN', 'CLIENT_SUCCESS'));

router.get ('/',         metricsQueryValidation, ctrl.getAll);
router.get ('/summary',  metricsQueryValidation, ctrl.getSummary);
router.post('/',         createMetricValidation, ctrl.create);

module.exports = router;
