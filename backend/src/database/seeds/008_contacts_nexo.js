const logger = require('../../shared/utils/logger');

// ─── Configuración del dataset ────────────────────────────────────────────────
//
// Período: 30 días (2026-05-08 → 2026-06-06), base UTC (Argentina = UTC-3)
// Story arc:
//   Días  0-6  (08-14 May): Operación normal
//   Días  7-13 (15-21 May): Incidente de sistema de pagos → volumen elevado
//   Días 14-20 (22-28 May): Recuperación gradual
//   Días 21-29 (29 May-06 Jun): Post-recuperación + pico de facturación
//
// Total: ~235 contactos

const BASE_DATE_UTC = new Date('2026-05-08T11:00:00.000Z'); // 8:00 AM Buenos Aires

const TOPICS = [
  'Consulta de saldo y movimientos',
  'Reclamo por cargo no reconocido',
  'Activación de tarjeta nueva',
  'Bloqueo de tarjeta por extravío',
  'Consulta de cuotas sin interés',
  'Solicitud de aumento de límite de crédito',
  'Seguro de compra y protección',
  'Solicitud de préstamo personal',
  'Baja del servicio',
  'Actualización de datos personales',
];

const AGENTS = [
  'Lucas Fernández',
  'Valentina Rodríguez',
  'Matías González',
  'Camila López',
  'Diego Martínez',
];

// Distribución de canales: PHONE 50%, CHAT 25%, EMAIL 15%, WHATSAPP 10%
const CHANNEL_WEIGHTS = [
  'PHONE', 'PHONE', 'PHONE', 'PHONE', 'PHONE',
  'CHAT',  'CHAT',  'CHAT',
  'EMAIL', 'EMAIL',
  'PHONE', 'PHONE', 'PHONE', 'PHONE', 'PHONE',
  'CHAT',  'CHAT',
  'EMAIL',
  'WHATSAPP', 'WHATSAPP',
];

// Distribución de estados: CLOSED 80%, PENDING 12%, OPEN 8%
const STATUS_WEIGHTS = [
  'CLOSED', 'CLOSED', 'CLOSED', 'CLOSED', 'CLOSED',
  'CLOSED', 'CLOSED', 'CLOSED',
  'PENDING', 'PENDING',
  'OPEN', 'OPEN',
  'CLOSED', 'CLOSED', 'CLOSED', 'CLOSED', 'CLOSED',
  'CLOSED', 'CLOSED', 'PENDING',
];

// Duración en segundos por canal (null = asincrónico)
const getDuration = (channel, idx) => {
  const seed = idx * 23 + 7;
  if (channel === 'PHONE')    return 150 + (seed % 300);   // 150–449 s (~5-7 min)
  if (channel === 'CHAT')     return 240 + (seed % 480);   // 240–719 s (~4-12 min)
  if (channel === 'WHATSAPP') return 90  + (seed % 210);   // 90–299 s (~1.5-5 min)
  return null; // EMAIL: asincrónico
};

// CSAT: 1-5, null para OPEN y algunos PENDING
const CSAT_PATTERN = [5, 4, 4, 5, 3, 5, 4, null, 4, 4, 5, 3, 5, 4, null, 4, 5, 4, 3, 5];

// Cantidad de contactos según el tipo de día
const getContactCount = (dayIdx) => {
  const phase =
    dayIdx <= 6  ? 'normal'    :
    dayIdx <= 13 ? 'incident'  :
    dayIdx <= 20 ? 'recovery'  : 'billing';

  const dow = (new Date(BASE_DATE_UTC.getTime() + dayIdx * 86400000)).getDay();
  const isWeekend = dow === 0 || dow === 6;

  const profiles = {
    normal:   { weekday: 10, weekend: 4 },
    incident: { weekday: 18, weekend: 6 },
    recovery: { weekday: 13, weekend: 5 },
    billing:  { weekday: 11, weekend: 4 },
  };

  return isWeekend ? profiles[phase].weekend : profiles[phase].weekday;
};

const run = async (client) => {
  // Verificar si ya existen contactos para Nexo
  const { rows: nexo } = await client.query(
    'SELECT id FROM clients WHERE code = $1',
    ['NEXO']
  );
  if (nexo.length === 0) throw new Error('[seed:contacts_nexo] Nexo client not found');
  const clientId = nexo[0].id;

  const { rows: existing } = await client.query(
    'SELECT COUNT(*) AS n FROM contacts WHERE client_id = $1',
    [clientId]
  );
  if (parseInt(existing[0].n) > 0) {
    logger.info('[seed:contacts_nexo] Already seeded, skipping');
    return;
  }

  // Cargar IDs de canales y estados
  const { rows: channels } = await client.query(
    'SELECT id, code FROM contact_channels'
  );
  const { rows: statuses } = await client.query(
    'SELECT id, code FROM contact_statuses'
  );
  const channelMap = Object.fromEntries(channels.map((c) => [c.code, c.id]));
  const statusMap  = Object.fromEntries(statuses.map((s) => [s.code, s.id]));

  let totalInserted = 0;
  let globalIdx = 0;

  for (let d = 0; d < 30; d++) {
    const dayBase   = new Date(BASE_DATE_UTC.getTime() + d * 86400000);
    const count     = getContactCount(d);

    for (let c = 0; c < count; c++) {
      const idx       = globalIdx++;
      const chCode    = CHANNEL_WEIGHTS[idx % CHANNEL_WEIGHTS.length];
      const stCode    = STATUS_WEIGHTS[idx % STATUS_WEIGHTS.length];
      const topic     = TOPICS[idx % TOPICS.length];
      const agent     = AGENTS[idx % AGENTS.length];
      const csat      = stCode === 'OPEN' ? null : CSAT_PATTERN[idx % CSAT_PATTERN.length];
      const duration  = getDuration(chCode, idx);

      // Timestamp dentro del horario de atención (8:00-20:00 ART = 11:00-23:00 UTC)
      const minuteOffset = (c * 67 + d * 13) % (12 * 60); // spread across 12h window
      const startedAt    = new Date(dayBase.getTime() + minuteOffset * 60000);
      const endedAt      = duration
        ? new Date(startedAt.getTime() + duration * 1000)
        : null;

      const metadata = {
        topic,
        agent,
        ...(csat !== null && { csat }),
      };

      await client.query(
        `INSERT INTO contacts
           (client_id, channel_id, status_id, started_at, ended_at, duration_seconds, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          clientId,
          channelMap[chCode],
          statusMap[stCode],
          startedAt.toISOString(),
          endedAt ? endedAt.toISOString() : null,
          duration,
          JSON.stringify(metadata),
        ]
      );
      totalInserted++;
    }
  }

  logger.info(`[seed:contacts_nexo] ${totalInserted} contacts seeded`);
};

module.exports = run;
