const { validationResult } = require('express-validator');
const service = require('./geography.service');

const validate = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ success: false, message: 'Datos inválidos', code: 'VALIDATION_ERROR', errors: errors.array() });
    return false;
  }
  return true;
};

const getRegions = async (req, res, next) => {
  try {
    const data = await service.getRegions();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getProvinces = async (req, res, next) => {
  try {
    const { geo } = req.query;
    const data = await service.getProvinces({ geo });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getProvinceById = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const { id } = req.params;
    const { geo } = req.query;
    const data = await service.getProvinceById(Number(id), { geo });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

const getHeatmap = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const { clientId, days } = req.query;
    const data = await service.getHeatmap(
      clientId ? parseInt(clientId, 10) : null,
      days     ? parseInt(days,     10) : 30,
    );
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

module.exports = { getRegions, getProvinces, getProvinceById, getHeatmap };
