const logger = require('../../shared/utils/logger');

// ─── Escenarios de simulación específicos para Nexo Card ─────────────────────
//
// Crea 2 escenarios propios del cliente (client_id = Nexo) y agrega
// parámetros de configuración realistas para un contact center financiero.
//
// Parámetros base del negocio (utilizados por el motor Erlang-C en Fase 15):
//   - agents_available:     25 agentes en turno pico
//   - volume_per_hour:      45 contactos/hora en condición normal
//   - sla_threshold_seconds: 30 s (umbral de nivel de servicio)
//   - sla_target_percent:   80 % (target SLA de la industria financiera)

const NEXO_SCENARIOS = [
  {
    name:        'NEXO_BILLING_CYCLE',
    description: 'Pico de fin de mes por cierre de resumen de tarjeta. Incremento de consultas de saldo, cuotas y reclamos.',
    config: {
      volume_multiplier:   1.6,
      avg_handle_time:     270,
      abandon_rate:        0.12,
      peak_hours:          [9, 10, 11, 17, 18, 19],
      primary_topics:      ['Consulta de saldo y movimientos', 'Consulta de cuotas sin interés', 'Reclamo por cargo no reconocido'],
    },
    params: [
      { key: 'agents_available',      value: 28,   desc: 'Agentes disponibles en turno pico (refuerzo de dotación)' },
      { key: 'volume_per_hour',       value: 72,   desc: 'Contactos por hora en pico de facturación' },
      { key: 'sla_threshold_seconds', value: 30,   desc: 'Umbral SLA en segundos' },
      { key: 'sla_target_percent',    value: 80,   desc: 'Target de nivel de servicio (%)' },
      { key: 'avg_patience_seconds',  value: 120,  desc: 'Tiempo promedio que espera un cliente antes de abandonar' },
    ],
  },
  {
    name:        'NEXO_FRAUD_INCIDENT',
    description: 'Incidente masivo de fraude: alto volumen de bloqueos de tarjeta y reclamos urgentes, AHT elevado por complejidad.',
    config: {
      volume_multiplier:   2.2,
      avg_handle_time:     340,
      abandon_rate:        0.25,
      peak_hours:          [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      primary_topics:      ['Bloqueo de tarjeta por extravío', 'Reclamo por cargo no reconocido', 'Seguro de compra y protección'],
    },
    params: [
      { key: 'agents_available',      value: 40,   desc: 'Agentes disponibles (dotación de emergencia)' },
      { key: 'volume_per_hour',       value: 99,   desc: 'Contactos por hora en pico de fraude' },
      { key: 'sla_threshold_seconds', value: 30,   desc: 'Umbral SLA en segundos' },
      { key: 'sla_target_percent',    value: 75,   desc: 'Target SLA reducido ante incidente masivo' },
      { key: 'avg_patience_seconds',  value: 90,   desc: 'Clientes más impacientes en situación de fraude' },
      { key: 'escalation_rate',       value: 0.35, desc: 'Tasa de escalación a supervisor (contactos complejos)' },
    ],
  },
];

// Parámetros base del negocio que aplican a TODOS los escenarios globales para Nexo
const GLOBAL_PARAMS = [
  { key: 'agents_available',      value: 25,  desc: 'Dotación base de agentes Nexo' },
  { key: 'volume_per_hour',       value: 45,  desc: 'Volumen base de contactos por hora' },
  { key: 'sla_threshold_seconds', value: 30,  desc: 'Umbral SLA estándar industria financiera' },
  { key: 'sla_target_percent',    value: 80,  desc: 'Target SLA Nexo (%)' },
  { key: 'avg_patience_seconds',  value: 110, desc: 'Tiempo promedio de espera tolerado por el cliente' },
];

const GLOBAL_SCENARIO_NAMES = ['NORMAL_OPERATION', 'HIGH_DEMAND', 'RECOVERY', 'EXCELLENT_OPERATION'];

const run = async (client) => {
  // Verificar cliente Nexo
  const { rows: nexo } = await client.query(
    'SELECT id FROM clients WHERE code = $1',
    ['NEXO']
  );
  if (nexo.length === 0) throw new Error('[seed:simulation_nexo] Nexo client not found');
  const clientId = nexo[0].id;

  // Verificar si ya existe simulación para Nexo
  const { rows: existing } = await client.query(
    'SELECT COUNT(*) AS n FROM simulation_scenarios WHERE client_id = $1',
    [clientId]
  );
  if (parseInt(existing[0].n) > 0) {
    logger.info('[seed:simulation_nexo] Already seeded, skipping');
    return;
  }

  // Obtener el admin user para created_by
  const { rows: admin } = await client.query(
    "SELECT id FROM users WHERE email = 'admin@apexgis.com'"
  );
  const adminId = admin[0]?.id ?? null;

  // Insertar escenarios propios de Nexo
  for (const scenario of NEXO_SCENARIOS) {
    const { rows: inserted } = await client.query(
      `INSERT INTO simulation_scenarios
         (client_id, name, description, config, status, created_by)
       VALUES ($1, $2, $3, $4, 'DRAFT', $5)
       ON CONFLICT (name) DO NOTHING
       RETURNING id`,
      [clientId, scenario.name, scenario.description, JSON.stringify(scenario.config), adminId]
    );

    if (inserted.length === 0) continue; // ya existía (name unique)
    const scenarioId = inserted[0].id;

    for (const p of scenario.params) {
      await client.query(
        `INSERT INTO simulation_config (scenario_id, param_key, param_value, description)
         VALUES ($1, $2, $3::jsonb, $4)
         ON CONFLICT (scenario_id, param_key) DO NOTHING`,
        [scenarioId, p.key, JSON.stringify(p.value), p.desc]
      );
    }
  }

  // Agregar parámetros base de Nexo a los escenarios globales
  for (const name of GLOBAL_SCENARIO_NAMES) {
    const { rows: scenario } = await client.query(
      'SELECT id FROM simulation_scenarios WHERE name = $1',
      [name]
    );
    if (scenario.length === 0) continue;
    const scenarioId = scenario[0].id;

    for (const p of GLOBAL_PARAMS) {
      await client.query(
        `INSERT INTO simulation_config (scenario_id, param_key, param_value, description)
         VALUES ($1, $2, $3::jsonb, $4)
         ON CONFLICT (scenario_id, param_key) DO NOTHING`,
        [scenarioId, p.key, JSON.stringify(p.value), p.desc]
      );
    }
  }

  logger.info('[seed:simulation_nexo] 2 Nexo scenarios + simulation configs seeded');
};

module.exports = run;
