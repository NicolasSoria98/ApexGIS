const { validationResult } = require('express-validator');
const service = require('./users.service');
const { success, created } = require('../../shared/utils/response');

const validate = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({
      success: false,
      message: 'Datos inválidos',
      code:    'VALIDATION_ERROR',
      errors:  errors.array(),
    });
    return false;
  }
  return true;
};

const getAll = async (req, res, next) => {
  try {
    const { isActive } = req.query;
    const users = await service.getAll({ isActive });
    return success(res, users);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const user = await service.getById(req.params.id);
    return success(res, user);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const { email, password, firstName, lastName, role, clientId } = req.body;
    const user = await service.create({ email, password, firstName, lastName, role, clientId });
    return created(res, user, 'Usuario creado correctamente');
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const { email, firstName, lastName, role, clientId } = req.body;
    const user = await service.update(
      req.params.id,
      req.user.id,
      { email, firstName, lastName, role, clientId }
    );
    return success(res, user, 'Usuario actualizado correctamente');
  } catch (err) { next(err); }
};

const toggleStatus = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const result = await service.toggleStatus(req.params.id, req.user.id);
    return success(res, result, `Usuario ${result.is_active ? 'activado' : 'desactivado'}`);
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, toggleStatus };
