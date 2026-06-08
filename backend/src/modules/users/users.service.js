const bcrypt   = require('bcrypt');
const AppError = require('../../shared/errors/AppError');
const repo     = require('./users.repository');

const BCRYPT_ROUNDS = 12;

const getAll = async ({ isActive } = {}) => {
  const filter = {};
  if (isActive !== undefined) filter.isActive = isActive === 'true' || isActive === true;
  return repo.findAll(filter);
};

const getById = async (id) => {
  const user = await repo.findById(id);
  if (!user) throw new AppError('Usuario no encontrado', 404, 'USER_NOT_FOUND');
  return user;
};

const create = async ({ email, password, firstName, lastName, role, clientId }) => {
  // Email uniqueness
  const existing = await repo.findByEmail(email);
  if (existing) throw new AppError('El email ya está en uso', 409, 'EMAIL_CONFLICT');

  // Resolve role
  const roleRow = await repo.findRoleByName(role);
  if (!roleRow) throw new AppError('Rol inválido', 400, 'INVALID_ROLE');

  // CLIENT role requires a clientId
  if (role === 'CLIENT' && !clientId) {
    throw new AppError('Se requiere un cliente para el rol CLIENT', 422, 'CLIENT_ID_REQUIRED');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  return repo.create({
    email,
    passwordHash,
    firstName,
    lastName,
    roleId:   roleRow.id,
    clientId: role === 'CLIENT' ? clientId : null,
  });
};

const update = async (id, requesterId, { email, firstName, lastName, role, clientId }) => {
  const existing = await repo.findById(id);
  if (!existing) throw new AppError('Usuario no encontrado', 404, 'USER_NOT_FOUND');

  // Email uniqueness (excluding self)
  if (email && email !== existing.email) {
    const conflict = await repo.findByEmail(email, id);
    if (conflict) throw new AppError('El email ya está en uso', 409, 'EMAIL_CONFLICT');
  }

  // Resolve new role if provided
  let roleId = null;
  let effectiveRole = existing.role_name;

  if (role) {
    const roleRow = await repo.findRoleByName(role);
    if (!roleRow) throw new AppError('Rol inválido', 400, 'INVALID_ROLE');
    roleId = roleRow.id;
    effectiveRole = role;
  }

  // CLIENT role requires clientId
  if (effectiveRole === 'CLIENT' && clientId === undefined && !existing.client_id) {
    throw new AppError('Se requiere un cliente para el rol CLIENT', 422, 'CLIENT_ID_REQUIRED');
  }

  // Determine clientId to persist
  let resolvedClientId;
  if (effectiveRole !== 'CLIENT') {
    resolvedClientId = null; // ADMIN and CLIENT_SUCCESS have no client
  } else {
    resolvedClientId = clientId !== undefined ? clientId : existing.client_id;
  }

  return repo.update(id, {
    email:     email     ?? null,
    firstName: firstName ?? null,
    lastName:  lastName  ?? null,
    roleId,
    clientId:  resolvedClientId,
  });
};

const toggleStatus = async (id, requesterId) => {
  if (id === requesterId) {
    throw new AppError('No podés desactivar tu propia cuenta', 403, 'SELF_DEACTIVATE');
  }
  const existing = await repo.findById(id);
  if (!existing) throw new AppError('Usuario no encontrado', 404, 'USER_NOT_FOUND');
  return repo.toggleStatus(id);
};

module.exports = { getAll, getById, create, update, toggleStatus };
