const bcrypt = require('bcrypt');
const logger = require('../../shared/utils/logger');

const BCRYPT_ROUNDS = 12;

// cs.nexo@apexgis.com  → CLIENT_SUCCESS — ve todos los clientes, gestiona la cuenta Nexo
// supervisor@nexocard.com.ar → CLIENT — acceso restringido solo a datos de Nexo
// analista@nexocard.com.ar   → CLIENT — acceso restringido solo a datos de Nexo
const USERS = [
  {
    email:      'cs.nexo@apexgis.com',
    password:   'ClientSuccess1!',
    first_name: 'Sofía',
    last_name:  'Pereyra',
    role:       'CLIENT_SUCCESS',
    client_code: null,
  },
  {
    email:      'supervisor@nexocard.com.ar',
    password:   'Nexo1234!',
    first_name: 'Hernán',
    last_name:  'Aguilar',
    role:       'CLIENT',
    client_code: 'NEXO',
  },
  {
    email:      'analista@nexocard.com.ar',
    password:   'Nexo1234!',
    first_name: 'Florencia',
    last_name:  'Castro',
    role:       'CLIENT',
    client_code: 'NEXO',
  },
];

const run = async (client) => {
  // Resolve role IDs
  const { rows: roles } = await client.query('SELECT id, name FROM roles');
  const roleMap = Object.fromEntries(roles.map((r) => [r.name, r.id]));

  // Resolve client ID for Nexo
  const { rows: clients } = await client.query(
    'SELECT id FROM clients WHERE code = $1',
    ['NEXO']
  );
  if (clients.length === 0) throw new Error('[seed:users_nexo] Nexo client not found — run 006 first');
  const nexoClientId = clients[0].id;

  let seeded = 0;

  for (const u of USERS) {
    const { rows: existing } = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [u.email]
    );
    if (existing.length > 0) continue;

    const passwordHash = await bcrypt.hash(u.password, BCRYPT_ROUNDS);
    const clientId     = u.client_code === 'NEXO' ? nexoClientId : null;
    const roleId       = roleMap[u.role];

    await client.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role_id, client_id, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE)`,
      [u.email, passwordHash, u.first_name, u.last_name, roleId, clientId]
    );
    seeded++;
  }

  logger.info(`[seed:users_nexo] ${seeded} user(s) seeded`);
};

module.exports = run;
