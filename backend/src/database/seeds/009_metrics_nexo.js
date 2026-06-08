const logger = require('../../shared/utils/logger');

// ─── Serie temporal de métricas diarias — Nexo Card S.A. ─────────────────────
//
// 30 días (2026-05-08 → 2026-06-06), 6 métricas por día = 180 registros
//
// Métricas:
//   VOLUME          → cantidad de contactos del día                  (unit: count)
//   AHT             → tiempo medio de atención en segundos          (unit: seconds)
//   SLA_COMPLIANCE  → % atendidos dentro del umbral de 30s          (unit: percent)
//   CSAT            → satisfacción promedio sobre 5                 (unit: score)
//   ABANDON_RATE    → % de contactos abandonados antes de atención  (unit: percent)
//   FCR             → % resueltos en el primer contacto             (unit: percent)
//
// Story arc (ver 008_contacts_nexo.js para la misma narrativa):
//   Días  0-6  (08-14 May): Operación normal, buenos KPIs
//   Días  7-13 (15-21 May): Incidente de sistema → KPIs degradados
//   Días 14-20 (22-28 May): Recuperación progresiva
//   Días 21-29 (29 May-06 Jun): Estabilización + pico de facturación

const BASE_DATE_UTC = new Date('2026-05-08T00:00:00.000Z');

// Perfiles por fase y tipo de día
//   [volume, aht_s, sla_pct, csat, abandon_pct, fcr_pct]
const PROFILES = {
  normal_weekday:   [132, 248, 88, 4.2, 8,  76],
  normal_weekend:   [38,  234, 93, 4.3, 5,  74],
  incident_weekday: [196, 298, 69, 3.7, 19, 61],
  incident_weekend: [64,  272, 80, 3.8, 13, 63],
  recovery_weekday: [153, 263, 82, 4.0, 12, 70],
  recovery_weekend: [46,  247, 88, 4.1, 8,  69],
  billing_weekday:  [157, 256, 85, 4.1, 10, 73],
  billing_weekend:  [43,  241, 91, 4.2, 6,  72],
};

// Variación determinista pequeña día a día para evitar valores planos
const JITTER = [0, 2, -2, 1, -1, 3, -3, 0, 1, -1, 2, -2, 0, 3, -3, 1, -1, 2, 0, -2, 1, 3, -1, 0, 2, -3, 1, -1, 2, 0];

const getProfile = (dayIdx) => {
  const dow = (new Date(BASE_DATE_UTC.getTime() + dayIdx * 86400000)).getDay();
  const isWeekend = dow === 0 || dow === 6;
  const phase =
    dayIdx <= 6  ? 'normal'    :
    dayIdx <= 13 ? 'incident'  :
    dayIdx <= 20 ? 'recovery'  : 'billing';

  return PROFILES[`${phase}_${isWeekend ? 'weekend' : 'weekday'}`];
};

const round2 = (n) => Math.round(n * 100) / 100;

const run = async (client) => {
  const { rows: nexo } = await client.query(
    'SELECT id FROM clients WHERE code = $1',
    ['NEXO']
  );
  if (nexo.length === 0) throw new Error('[seed:metrics_nexo] Nexo client not found');
  const clientId = nexo[0].id;

  const { rows: existing } = await client.query(
    'SELECT COUNT(*) AS n FROM metrics WHERE client_id = $1',
    [clientId]
  );
  if (parseInt(existing[0].n) > 0) {
    logger.info('[seed:metrics_nexo] Already seeded, skipping');
    return;
  }

  const METRICS = [
    { key: 'VOLUME',         unit: 'count',   idx: 0 },
    { key: 'AHT',            unit: 'seconds', idx: 1 },
    { key: 'SLA_COMPLIANCE', unit: 'percent', idx: 2 },
    { key: 'CSAT',           unit: 'score',   idx: 3 },
    { key: 'ABANDON_RATE',   unit: 'percent', idx: 4 },
    { key: 'FCR',            unit: 'percent', idx: 5 },
  ];

  let inserted = 0;

  for (let d = 0; d < 30; d++) {
    const profile    = getProfile(d);
    const j          = JITTER[d];
    const periodStart = new Date(BASE_DATE_UTC.getTime() + d * 86400000);
    const periodEnd   = new Date(periodStart.getTime() + 86400000 - 1000);

    const dailyValues = [
      Math.max(1,    Math.round(profile[0] + j * 2)),       // VOLUME
      Math.max(60,   Math.round(profile[1] + j * 3)),       // AHT
      round2(Math.min(99, Math.max(50, profile[2] + j))),   // SLA_COMPLIANCE
      round2(Math.min(5,  Math.max(1,  profile[3] + j * 0.05))), // CSAT
      round2(Math.min(50, Math.max(0,  profile[4] + j * 0.5))),  // ABANDON_RATE
      round2(Math.min(99, Math.max(30, profile[5] + j))),   // FCR
    ];

    for (const metric of METRICS) {
      await client.query(
        `INSERT INTO metrics (client_id, metric_key, metric_value, unit, period_start, period_end, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          clientId,
          metric.key,
          dailyValues[metric.idx],
          metric.unit,
          periodStart.toISOString(),
          periodEnd.toISOString(),
          JSON.stringify({ granularity: 'daily', source: 'seed' }),
        ]
      );
      inserted++;
    }
  }

  logger.info(`[seed:metrics_nexo] ${inserted} metric records seeded (30 days × 6 KPIs)`);
};

module.exports = run;
