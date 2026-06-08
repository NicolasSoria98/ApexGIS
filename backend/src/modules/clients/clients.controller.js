const { validationResult } = require('express-validator');
const service = require('./clients.service');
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
    const clients = await service.getAll({ isActive });
    return success(res, clients);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const client = await service.getById(parseInt(req.params.id, 10));
    return success(res, client);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const client = await service.create(req.body);
    return created(res, client, 'Cliente creado correctamente');
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const client = await service.update(parseInt(req.params.id, 10), req.body);
    return success(res, client, 'Cliente actualizado correctamente');
  } catch (err) { next(err); }
};

const toggleStatus = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const result = await service.toggleStatus(parseInt(req.params.id, 10));
    return success(res, result, `Cliente ${result.is_active ? 'activado' : 'desactivado'}`);
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, toggleStatus };
