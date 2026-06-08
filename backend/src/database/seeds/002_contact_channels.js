const logger = require('../../shared/utils/logger');

const CHANNELS = [
  { code: 'PHONE',    name: 'Teléfono' },
  { code: 'EMAIL',    name: 'Correo electrónico' },
  { code: 'CHAT',     name: 'Chat en línea' },
  { code: 'WHATSAPP', name: 'WhatsApp' },
];

const run = async (client) => {
  for (const ch of CHANNELS) {
    await client.query(
      `INSERT INTO contact_channels (code, name)
       VALUES ($1, $2)
       ON CONFLICT (code) DO NOTHING`,
      [ch.code, ch.name]
    );
  }
  logger.info('[seed:contact_channels] 4 channels seeded');
};

module.exports = run;
