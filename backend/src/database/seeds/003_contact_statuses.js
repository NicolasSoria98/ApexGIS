const logger = require('../../shared/utils/logger');

const STATUSES = [
  { code: 'OPEN',    name: 'Abierto' },
  { code: 'CLOSED',  name: 'Cerrado' },
  { code: 'PENDING', name: 'Pendiente' },
];

const run = async (client) => {
  for (const st of STATUSES) {
    await client.query(
      `INSERT INTO contact_statuses (code, name)
       VALUES ($1, $2)
       ON CONFLICT (code) DO NOTHING`,
      [st.code, st.name]
    );
  }
  logger.info('[seed:contact_statuses] 3 statuses seeded');
};

module.exports = run;
