const { pool } = require('../../config/database');

const findAll = async ({ isActive } = {}) => {
  const conditions = [];
  const values     = [];

  if (isActive !== undefined) {
    conditions.push(`is_active = $${values.length + 1}`);
    values.push(isActive);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await pool.query(
    `SELECT id, name, code, address, phone, email, is_active, created_at, updated_at
     FROM clients
     ${where}
     ORDER BY name ASC`,
    values
  );
  return rows;
};

const findById = async (id) => {
  const { rows } = await pool.query(
    `SELECT id, name, code, address, phone, email, is_active, created_at, updated_at
     FROM clients
     WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
};

const findByCode = async (code, excludeId = null) => {
  const { rows } = await pool.query(
    `SELECT id FROM clients WHERE code = $1 ${excludeId ? 'AND id <> $2' : ''}`,
    excludeId ? [code, excludeId] : [code]
  );
  return rows[0] ?? null;
};

const create = async ({ name, code, address, phone, email }) => {
  const { rows } = await pool.query(
    `INSERT INTO clients (name, code, address, phone, email)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, code, address, phone, email, is_active, created_at, updated_at`,
    [name, code || null, address || null, phone || null, email || null]
  );
  return rows[0];
};

const update = async (id, { name, code, address, phone, email }) => {
  const { rows } = await pool.query(
    `UPDATE clients
     SET name    = COALESCE($2, name),
         code    = COALESCE($3, code),
         address = COALESCE($4, address),
         phone   = COALESCE($5, phone),
         email   = COALESCE($6, email)
     WHERE id = $1
     RETURNING id, name, code, address, phone, email, is_active, created_at, updated_at`,
    [id, name || null, code || null, address || null, phone || null, email || null]
  );
  return rows[0] ?? null;
};

const toggleStatus = async (id) => {
  const { rows } = await pool.query(
    `UPDATE clients
     SET is_active = NOT is_active
     WHERE id = $1
     RETURNING id, is_active`,
    [id]
  );
  return rows[0] ?? null;
};

module.exports = { findAll, findById, findByCode, create, update, toggleStatus };
