const logger = require('../../shared/utils/logger');

// ─── Seed 012: province assignment + KPI metadata enrichment ──────────────────
//
// Assigns province_id to all existing Nexo contacts using Argentina's
// population-weighted distribution and enriches each contact's JSONB metadata
// with per-contact KPI indicators needed by the geographic heatmap:
//
//   wait_seconds  — time the caller waited before being answered (0–180 s)
//   sla_met       — true if wait_seconds <= 30 (SLA threshold)
//   fcr           — true if issue resolved in first contact
//   abandoned     — true if caller hung up before being answered
//
// Population weights are based on INDEC 2022 census estimates.
// Phase-based parameters match the story arc in 008_contacts_nexo.js and
// 009_metrics_nexo.js so that heatmap KPIs are consistent with the
// existing national metric time series.
//
// Idempotent: skips if any contact already has province_id set.

// ─── Province population distribution (INDEC codes, resolved to IDs at runtime) ─
// Flat array of 100 slots → province_code = SLOT_CODES[contactIndex % 100]
// Uses province codes instead of hardcoded IDs so the seed works on any DB instance.
const SLOT_CODES = [
  // Buenos Aires (code=06) — 38 slots
  '06','06','06','06','06','06','06','06','06','06','06','06','06','06','06','06','06','06','06',
  '06','06','06','06','06','06','06','06','06','06','06','06','06','06','06','06','06','06','06',
  // Córdoba (code=14) — 8 slots
  '14','14','14','14','14','14','14','14',
  // Santa Fe (code=82) — 8 slots
  '82','82','82','82','82','82','82','82',
  // CABA (code=02) — 7 slots
  '02','02','02','02','02','02','02',
  // Mendoza (code=50) — 4 slots
  '50','50','50','50',
  // Tucumán (code=90) — 4 slots
  '90','90','90','90',
  // Entre Ríos (code=30) — 3 slots
  '30','30','30',
  // Salta (code=66) — 3 slots
  '66','66','66',
  // Misiones (code=54) — 3 slots
  '54','54','54',
  // Chaco (code=22) — 2 slots
  '22','22',
  // Corrientes (code=18) — 2 slots
  '18','18',
  // Santiago del Estero (code=86) — 2 slots
  '86','86',
  // San Juan (code=70) — 2 slots
  '70','70',
  // Jujuy (code=38) — 2 slots
  '38','38',
  // Río Negro (code=62) — 2 slots
  '62','62',
  // Remaining 9 provinces — 1 slot each
  '58', // Neuquén
  '26', // Chubut
  '74', // San Luis
  '10', // Catamarca
  '42', // La Pampa
  '46', // La Rioja
  '34', // Formosa
  '78', // Santa Cruz
  '94', // Tierra del Fuego
];
// Total: 100 slots

// ─── Phase boundaries (mirrors 008/009 seeds) ─────────────────────────────────
const BASE_DATE_UTC = new Date('2026-05-08T00:00:00.000Z');

const getPhase = (startedAt) => {
  const dayIdx = Math.floor((new Date(startedAt) - BASE_DATE_UTC) / 86400000);
  if (dayIdx <= 6)  return 'normal';
  if (dayIdx <= 13) return 'incident';
  if (dayIdx <= 20) return 'recovery';
  return 'billing';
};

// SLA target per phase: matches national SLA_COMPLIANCE in metrics seed
// (used as % of contacts that get sla_met=true)
const PHASE_SLA   = { normal: 88, incident: 69, recovery: 82, billing: 85 };
const PHASE_FCR   = { normal: 76, incident: 61, recovery: 70, billing: 73 };
const PHASE_ABAND = { normal: 8,  incident: 20, recovery: 12, billing: 10 };

// Wait seconds by phase and whether SLA was met
const waitSeconds = (phase, slaMet, idx) => {
  if (slaMet) {
    // answered quickly: 3–28 s
    const base = { normal: 8, incident: 15, recovery: 10, billing: 9 };
    return base[phase] + (idx * 7) % 20;
  }
  // waited too long: 31–150 s
  const base = { normal: 35, incident: 60, recovery: 42, billing: 38 };
  return base[phase] + (idx * 11) % 100;
};

const run = async (client) => {
  // ── Guard: idempotent check ────────────────────────────────────────────────
  const { rows: nexo } = await client.query(
    'SELECT id FROM clients WHERE code = $1',
    ['NEXO']
  );
  if (nexo.length === 0) throw new Error('[seed:contact_provinces] Nexo client not found');
  const clientId = nexo[0].id;

  const { rows: check } = await client.query(
    'SELECT COUNT(*) AS n FROM contacts WHERE client_id = $1 AND province_id IS NOT NULL',
    [clientId]
  );
  if (parseInt(check[0].n) > 0) {
    logger.info('[seed:contact_provinces] Already seeded, skipping');
    return;
  }

  // ── Resolve province codes → IDs from this DB instance ────────────────────
  const { rows: provRows } = await client.query('SELECT id, code FROM provinces');
  const codeToId = Object.fromEntries(provRows.map((r) => [r.code, r.id]));
  const missingCodes = [...new Set(SLOT_CODES)].filter((c) => !codeToId[c]);
  if (missingCodes.length > 0) {
    throw new Error(`[seed:contact_provinces] Province codes not found in DB: ${missingCodes.join(', ')}`);
  }

  // ── Fetch all contacts ordered deterministically ───────────────────────────
  const { rows: contacts } = await client.query(
    `SELECT id, started_at FROM contacts WHERE client_id = $1 ORDER BY started_at, id`,
    [clientId]
  );

  logger.info(`[seed:contact_provinces] Enriching ${contacts.length} contacts`);

  let updated = 0;

  for (let i = 0; i < contacts.length; i++) {
    const contact    = contacts[i];
    const phase      = getPhase(contact.started_at);
    const provinceId = codeToId[SLOT_CODES[i % SLOT_CODES.length]];

    // Deterministic KPI indicators based on phase thresholds + contact index
    const slaMet   = (i % 100) < PHASE_SLA[phase];
    const fcr      = (i * 3  % 100) < PHASE_FCR[phase];
    const abandoned = (i * 7  % 100) < PHASE_ABAND[phase];
    const wait     = waitSeconds(phase, slaMet, i);

    await client.query(
      `UPDATE contacts
         SET province_id = $1,
             metadata    = metadata || $2::jsonb
       WHERE id = $3`,
      [
        provinceId,
        JSON.stringify({ wait_seconds: wait, sla_met: slaMet, fcr, abandoned }),
        contact.id,
      ]
    );
    updated++;
  }

  logger.info(`[seed:contact_provinces] ${updated} contacts updated with province + KPI metadata`);
};

module.exports = run;
