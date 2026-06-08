const bcrypt = require('bcrypt');
const logger = require('../../shared/utils/logger');
const env    = require('../../config/env');

const BCRYPT_ROUNDS = 12;

const run = async (client) => {
  const { rows } = await client.query("SELECT id FROM roles WHERE name = 'ADMIN'");
  if (rows.length === 0) {
    throw new Error('[seed:admin_user] ADMIN role not found — run roles seed first');
  }

  const roleId       = rows[0].id;
  const passwordHash = await bcrypt.hash(env.admin.password, BCRYPT_ROUNDS);

  await client.query(
    `INSERT INTO users (email, password_hash, first_name, last_name, role_id, is_active)
     VALUES ($1, $2, $3, $4, $5, TRUE)
     ON CONFLICT (email) DO NOTHING`,
    [env.admin.email, passwordHash, env.admin.firstName, env.admin.lastName, roleId]
  );

  logger.info('[seed:admin_user] Admin user seeded', { email: env.admin.email });
};

module.exports = run;
