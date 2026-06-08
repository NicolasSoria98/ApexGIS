const { body, query } = require('express-validator');

// Stub — expand when implementing Dashboard/Metrics phase
const metricsQueryValidation = [
  query('clientId').optional().isInt({ min: 1 }),
  query('metricKey').optional().trim(),
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601(),
];

const createMetricValidation = [
  body('metricKey').notEmpty().trim().withMessage('metricKey required'),
  body('metricValue').isNumeric().withMessage('metricValue must be numeric'),
];

module.exports = { metricsQueryValidation, createMetricValidation };
