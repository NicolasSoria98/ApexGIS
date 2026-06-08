const AppError = require('../../shared/errors/AppError');
const repo     = require('./clients.repository');

const getAll = async ({ isActive } = {}) => {
  const filter = {};
  if (isActive !== undefined) filter.isActive = isActive === 'true' || isActive === true;
  return repo.findAll(filter);
};

const getById = async (id) => {
  const client = await repo.findById(id);
  if (!client) throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
  return client;
};

const create = async (data) => {
  if (data.code) {
    const exists = await repo.findByCode(data.code);
    if (exists) throw new AppError('El código de cliente ya existe', 409, 'CLIENT_CODE_CONFLICT');
  }
  return repo.create(data);
};

const update = async (id, data) => {
  const existing = await repo.findById(id);
  if (!existing) throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');

  if (data.code && data.code !== existing.code) {
    const conflict = await repo.findByCode(data.code, id);
    if (conflict) throw new AppError('El código de cliente ya existe', 409, 'CLIENT_CODE_CONFLICT');
  }

  return repo.update(id, data);
};

const toggleStatus = async (id) => {
  const existing = await repo.findById(id);
  if (!existing) throw new AppError('Cliente no encontrado', 404, 'CLIENT_NOT_FOUND');
  return repo.toggleStatus(id);
};

module.exports = { getAll, getById, create, update, toggleStatus };
