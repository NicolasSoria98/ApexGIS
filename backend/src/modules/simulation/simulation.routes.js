const router = require('express').Router();
const ctrl   = require('./simulation.controller');
const { scenarioIdValidation, runValidation, updateStatusValidation } = require('./simulation.validation');
const auth      = require('../../middleware/auth.middleware');
const authorize = require('../../middleware/authorize.middleware');

router.use(auth, authorize('ADMIN', 'CLIENT_SUCCESS'));

router.get  ('/scenarios',               ctrl.getScenarios);
router.get  ('/scenarios/:id',           scenarioIdValidation, ctrl.getScenarioById);
router.post ('/run',                     runValidation, ctrl.runSimulation);
router.patch('/scenarios/:id/status',    updateStatusValidation, ctrl.updateStatus);

module.exports = router;
