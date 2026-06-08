const { body, param } = require('express-validator');

const createClientValidation = [
  body('name')
    .notEmpty().withMessage('El nombre del cliente es obligatorio')
    .trim()
    .isLength({ max: 255 }).withMessage('Máximo 255 caracteres'),

  body('code')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .toUpperCase()
    .isLength({ max: 50 }).withMessage('Máximo 50 caracteres')
    .matches(/^[A-Z0-9_-]+$/).withMessage('Solo letras, números, guion y guion bajo'),

  body('email')
    .optional({ nullable: true, checkFalsy: true })
    .isEmail().withMessage('Email inválido')
    .normalizeEmail(),

  body('phone')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 50 }).withMessage('Máximo 50 caracteres'),

  body('address')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 500 }).withMessage('Máximo 500 caracteres'),
];

const updateClientValidation = [
  param('id').isInt({ min: 1 }).withMessage('ID de cliente inválido'),

  body('name')
    .optional()
    .notEmpty().withMessage('El nombre no puede estar vacío')
    .trim()
    .isLength({ max: 255 }),

  body('code')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .toUpperCase()
    .isLength({ max: 50 })
    .matches(/^[A-Z0-9_-]+$/),

  body('email')
    .optional({ nullable: true, checkFalsy: true })
    .isEmail()
    .normalizeEmail(),

  body('phone')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 50 }),

  body('address')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 500 }),
];

module.exports = { createClientValidation, updateClientValidation };
