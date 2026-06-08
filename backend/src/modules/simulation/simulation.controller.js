const { validationResult } = require('express-validator');
const service = require('./simulation.service');

const validate = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({ success: false, message: 'Datos inválidos', code: 'VALIDATION_ERROR', errors: errors.array() });
    return false;
  }
  return true;
};

const getScenarios = async (req, res, next) => {
  try {
    const data = await service.getScenarios();
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const getScenarioById = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const data = await service.getScenarioById(Number(req.params.id));
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const runSimulation = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const { agentsAvailable, volumePerHour, ahtSeconds, slaThresholdSeconds, slaTargetPercent, scenarioId } = req.body;
    const data = await service.runSimulation({
      agentsAvailable:    Number(agentsAvailable),
      volumePerHour:      Number(volumePerHour),
      ahtSeconds:         Number(ahtSeconds),
      slaThresholdSeconds: Number(slaThresholdSeconds),
      slaTargetPercent:   Number(slaTargetPercent),
      scenarioId:         scenarioId ? Number(scenarioId) : undefined,
    });
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const updateStatus = async (req, res, next) => {
  try {
    if (!validate(req, res)) return;
    const data = await service.updateStatus(Number(req.params.id), req.body.status);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

module.exports = { getScenarios, getScenarioById, runSimulation, updateStatus };
