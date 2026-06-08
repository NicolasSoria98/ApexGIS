const logger = require('../../shared/utils/logger');

const CLIENT = {
  name:    'Nexo Card S.A.',
  code:    'NEXO',
  address: 'Av. Corrientes 1234, CABA, Argentina',
  phone:   '+54 11 5000-0000',
  email:   'contacto@nexocard.com.ar',
};

const run = async (client) => {
  const { rows } = await client.query(
    'SELECT id FROM clients WHERE code = $1',
    [CLIENT.code]
  );

  if (rows.length > 0) {
    logger.info('[seed:client_nexo] Already exists, skipping');
    return;
  }

  await client.query(
    `INSERT INTO clients (name, code, address, phone, email)
     VALUES ($1, $2, $3, $4, $5)`,
    [CLIENT.name, CLIENT.code, CLIENT.address, CLIENT.phone, CLIENT.email]
  );

  logger.info('[seed:client_nexo] Nexo Card S.A. seeded');
};

module.exports = run;
