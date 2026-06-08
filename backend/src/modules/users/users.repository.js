const { pool } = require('../../config/database');

const BASE_SELECT = `
  SELECT u.id, u.email, u.first_name, u.last_name, u.is_active,
         u.client_id, u.last_login_at, u.created_at, u.updated_at,
         r.id   AS role_id,
         r.name AS role_name,
         c.name AS client_name
  FROM users u
  JOIN  roles   r ON r.id = u.role_id
  LEFT JOIN clients c ON c.id = u.client_id
`;

const findAll = async ({ isActive } = {}) => {
  const conditions = [];
  const values     = [];

  if (isActive !== undefined) {
    conditions.push(`u.is_active = $${values.length + 1}`);
    values.push(isActive);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `${BASE_SELECT} ${where} ORDER BY u.created_at DESC`,
    values
  );
  return rows;
};

const findById = async (id) => {
  const { rows } = await pool.query(
    `${BASE_SELECT} WHERE u.id = $1`,
    [id]
  );
  return rows[0] ?? null;
};

const findByEmail = async (email, excludeId = null) => {
  const { rows } = await pool.query(
    `SELECT id FROM users WHERE email = $1 ${excludeId ? 'AND id <> $2' : ''}`,
    excludeId ? [email, excludeId] : [email]
  );
  return rows[0] ?? null;
};

const findRoleByName = async (name) => {
  const { rows } = await pool.query(
    'SELECT id FROM roles WHERE name = $1',
    [name]
  );
  return rows[0] ?? null;
};

const create = async ({ email, passwordHash, firstName, lastName, roleId, clientId }) => {
  const { rows } = await pool.query(
    `INSERT INTO users (email, password_hash, first_name, last_name, role_id, client_id, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, TRUE)
     RETURNING id`,
    [email, passwordHash, firstName, lastName, roleId, clientId ?? null]
  );
  return findById(rows[0].id);
};

const update = async (id, { email, firstName, lastName, roleId, clientId }) => {
  await pool.query(
    `UPDATE users
     SET email      = COALESCE($2, email),
         first_name = COALESCE($3, first_name),
         last_name  = COALESCE($4, last_name),
         role_id    = COALESCE($5, role_id),
         client_id  = $6
     WHERE id = $1`,
    [id, email ?? null, firstName ?? null, lastName ?? null, roleId ?? null, clientId ?? null]
  );
  return findById(id);
};

const toggleStatus = async (id) => {
  const { rows } = await pool.query(
    `UPDATE users SET is_active = NOT is_active WHERE id = $1 RETURNING id, is_active`,
    [id]
  );
  return rows[0] ?? null;
};

module.exports = { findAll, findById, findByEmail, findRoleByName, create, update, toggleStatus };
