const router    = require('express').Router();
const ctrl      = require('./geography.controller');
const { provinceByIdValidation, heatmapValidation } = require('./geography.validation');
const auth      = require('../../middleware/auth.middleware');
const authorize = require('../../middleware/authorize.middleware');

// All authenticated roles can access geographic data
router.use(auth, authorize('ADMIN', 'CLIENT_SUCCESS', 'CLIENT'));

router.get('/regions',           ctrl.getRegions);
router.get('/provinces',         ctrl.getProvinces);
router.get('/provinces/:id',     provinceByIdValidation, ctrl.getProvinceById);
router.get('/heatmap',           heatmapValidation,      ctrl.getHeatmap);

module.exports = router;
