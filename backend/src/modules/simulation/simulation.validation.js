const { param, body } = require('express-validator');

const scenarioIdValidation = [
  param('id').isInt({ min: 1 }).withMessage('Valid scenario ID required'),
];

const runValidation = [
  body('agentsAvailable')
    .isInt({ min: 1, max: 500 })
    .withMessage('agentsAvailable debe ser un entero entre 1 y 500'),
  body('volumePerHour')
    .isInt({ min: 1, max: 10000 })
    .withMessage('volumePerHour debe ser un entero entre 1 y 10000'),
  body('ahtSeconds')
    .isInt({ min: 10, max: 3600 })
    .withMessage('ahtSeconds debe ser un entero entre 10 y 3600'),
  body('slaThresholdSeconds')
    .isInt({ min: 5, max: 600 })
    .withMessage('slaThresholdSeconds debe ser un entero entre 5 y 600'),
  body('slaTargetPercent')
    .isFloat({ min: 1, max: 100 })
    .withMessage('slaTargetPercent debe ser un número entre 1 y 100'),
  body('scenarioId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('scenarioId debe ser un entero positivo'),
];

const updateStatusValidation = [
  param('id').isInt({ min: 1 }).withMessage('Valid scenario ID required'),
  body('status')
    .isIn(['DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED'])
    .withMessage('Status must be DRAFT | ACTIVE | PAUSED | COMPLETED'),
];

module.exports = { scenarioIdValidation, runValidation, updateStatusValidation };
