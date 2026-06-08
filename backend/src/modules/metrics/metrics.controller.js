const { validationResult } = require('express-validator');
const service = require('./metrics.service');
const { success, created } = require('../../shared/utils/response');

const validate = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ success: false, message: 'Datos inválidos', code: 'VALIDATION_ERROR', errors: errors.array() });
    return false;
  }
  return true;
};

const getSummary = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const { clientId, days } = req.query;
    const data = await service.getSummary({ clientId, days: days ? parseInt(days, 10) : 30 });
    return success(res, data);
  } catch (err) { next(err); }
};

const getAll = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const { clientId, metricKey, from, to } = req.query;
    const data = await service.getAll({ clientId, metricKey, from, to });
    return success(res, data);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const metric = await service.create(req.body);
    return created(res, metric);
  } catch (err) { next(err); }
};

module.exports = { getSummary, getAll, create };
