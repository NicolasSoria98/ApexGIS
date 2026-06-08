const { body, param } = require('express-validator');

const VALID_ROLES = ['ADMIN', 'CLIENT_SUCCESS', 'CLIENT'];

const createUserValidation = [
  body('email')
    .notEmpty().withMessage('El email es obligatorio')
    .isEmail().withMessage('Email inválido')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('La contraseña es obligatoria')
    .isLength({ min: 8 }).withMessage('Mínimo 8 caracteres')
    .matches(/[A-Z]/).withMessage('Debe contener al menos una mayúscula')
    .matches(/[0-9]/).withMessage('Debe contener al menos un número')
    .matches(/[^A-Za-z0-9]/).withMessage('Debe contener al menos un carácter especial'),

  body('firstName')
    .notEmpty().withMessage('El nombre es obligatorio')
    .trim()
    .isLength({ max: 100 }),

  body('lastName')
    .notEmpty().withMessage('El apellido es obligatorio')
    .trim()
    .isLength({ max: 100 }),

  body('role')
    .notEmpty().withMessage('El rol es obligatorio')
    .isIn(VALID_ROLES).withMessage(`Rol inválido. Válidos: ${VALID_ROLES.join(', ')}`),

  // clientId: obligatorio solo si role=CLIENT; la validación condicional se hace en el servicio
  body('clientId')
    .optional({ nullable: true })
    .isInt({ min: 1 }).withMessage('ID de cliente inválido'),
];

const updateUserValidation = [
  param('id').isUUID().withMessage('ID de usuario inválido'),

  body('firstName')
    .optional()
    .notEmpty().withMessage('El nombre no puede estar vacío')
    .trim()
    .isLength({ max: 100 }),

  body('lastName')
    .optional()
    .notEmpty().withMessage('El apellido no puede estar vacío')
    .trim()
    .isLength({ max: 100 }),

  body('email')
    .optional()
    .isEmail().withMessage('Email inválido')
    .normalizeEmail(),

  body('role')
    .optional()
    .isIn(VALID_ROLES).withMessage(`Rol inválido. Válidos: ${VALID_ROLES.join(', ')}`),

  body('clientId')
    .optional({ nullable: true })
    .isInt({ min: 1 }).withMessage('ID de cliente inválido'),
];

module.exports = { createUserValidation, updateUserValidation };
