const { param, query } = require('express-validator');

// Stub — expand when implementing GIS phase
const provinceByIdValidation = [
  param('id').isInt({ min: 1 }).withMessage('Valid province ID required'),
];

// Future: bounding box and point queries for spatial searches
const spatialQueryValidation = [
  query('lng').optional().isFloat({ min: -180, max: 180 }),
  query('lat').optional().isFloat({ min: -90,  max: 90  }),
];

const heatmapValidation = [
  query('days').optional().isInt({ min: 1, max: 365 }).withMessage('days must be 1–365'),
  query('clientId').optional().isInt({ min: 1 }).withMessage('clientId must be a positive integer'),
];

module.exports = { provinceByIdValidation, spatialQueryValidation, heatmapValidation };
