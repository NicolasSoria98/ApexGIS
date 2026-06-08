const logger = require('../../shared/utils/logger');

const ROLES = [
  {
    name:        'ADMIN',
    description: 'Administrador de la plataforma. Acceso completo a todos los módulos.',
  },
  {
    name:        'CLIENT_SUCCESS',
    description: 'Client Success Specialist. Acceso al dashboard operacional y visualizador GIS.',
  },
  {
    name:        'CLIENT',
    description: 'Cliente. Acceso al dashboard ejecutivo de su organización.',
  },
];

const run = async (client) => {
  for (const role of ROLES) {
    await client.query(
      `INSERT INTO roles (name, description)
       VALUES ($1, $2)
       ON CONFLICT (name) DO NOTHING`,
      [role.name, role.description]
    );
  }
  logger.info('[seed:roles] 3 roles seeded');
};

module.exports = run;
