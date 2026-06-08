const { pool } = require('../../config/database');

const findUserByEmail = async (email) => {
  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.password_hash, u.first_name, u.last_name,
            u.is_active, u.role_id, u.client_id,
            r.name AS role_name
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.email = $1`,
    [email]
  );
  return rows[0] ?? null;
};

const findUserById = async (id) => {
  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.first_name, u.last_name,
            u.is_active, u.role_id, u.client_id,
            r.name AS role_name
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.id = $1`,
    [id]
  );
  return rows[0] ?? null;
};

const saveRefreshToken = async (userId, tokenHash, expiresAt) => {
  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt]
  );
};

const findRefreshToken = async (tokenHash) => {
  const { rows } = await pool.query(
    `SELECT rt.id, rt.user_id, rt.expires_at, rt.is_revoked,
            u.email, u.is_active, u.client_id,
            r.name AS role_name
     FROM refresh_tokens rt
     JOIN users u  ON u.id  = rt.user_id
     JOIN roles r  ON r.id  = u.role_id
     WHERE rt.token_hash = $1`,
    [tokenHash]
  );
  return rows[0] ?? null;
};

const revokeRefreshToken = async (tokenHash) => {
  await pool.query(
    'UPDATE refresh_tokens SET is_revoked = TRUE WHERE token_hash = $1',
    [tokenHash]
  );
};

const revokeAllUserTokens = async (userId) => {
  await pool.query(
    'UPDATE refresh_tokens SET is_revoked = TRUE WHERE user_id = $1 AND is_revoked = FALSE',
    [userId]
  );
};

const updateLastLogin = async (userId) => {
  await pool.query(
    'UPDATE users SET last_login_at = NOW() WHERE id = $1',
    [userId]
  );
};

module.exports = {
  findUserByEmail,
  findUserById,
  saveRefreshToken,
  findRefreshToken,
  revokeRefreshToken,
  revokeAllUserTokens,
  updateLastLogin,
};
