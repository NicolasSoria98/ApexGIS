const logger = require('../../shared/utils/logger');

const SCENARIOS = [
  {
    name:        'NORMAL_OPERATION',
    description: 'Operación estándar del centro de contacto. Volumen y tiempos dentro de parámetros normales.',
    config: {
      volume_multiplier: 1.0,
      avg_handle_time:   240,
      abandon_rate:      0.05,
    },
  },
  {
    name:        'HIGH_DEMAND',
    description: 'Demanda elevada. Incremento sostenido del volumen de contactos.',
    config: {
      volume_multiplier: 1.8,
      avg_handle_time:   260,
      abandon_rate:      0.12,
    },
  },
  {
    name:        'REGIONAL_INCIDENT',
    description: 'Incidente regional que concentra el volumen en provincias específicas.',
    config: {
      volume_multiplier:  1.5,
      avg_handle_time:    280,
      abandon_rate:       0.15,
      affected_provinces: [],
    },
  },
  {
    name:        'SATURATED_OPERATION',
    description: 'Centro de contacto operando al límite de su capacidad. Alto tiempo de espera y abandono.',
    config: {
      volume_multiplier: 2.5,
      avg_handle_time:   320,
      abandon_rate:      0.30,
    },
  },
  {
    name:        'RECOVERY',
    description: 'Fase de recuperación post-incidente. Normalización gradual del servicio.',
    config: {
      volume_multiplier: 1.3,
      avg_handle_time:   255,
      abandon_rate:      0.08,
    },
  },
  {
    name:        'EXCELLENT_OPERATION',
    description: 'Condiciones óptimas de operación. KPIs por encima del objetivo.',
    config: {
      volume_multiplier: 0.9,
      avg_handle_time:   200,
      abandon_rate:      0.02,
    },
  },
];

const run = async (client) => {
  for (const scenario of SCENARIOS) {
    await client.query(
      `INSERT INTO simulation_scenarios (name, description, config, status)
       VALUES ($1, $2, $3, 'DRAFT')
       ON CONFLICT (name) DO NOTHING`,
      [scenario.name, scenario.description, JSON.stringify(scenario.config)]
    );
  }
  logger.info('[seed:simulation_scenarios] 6 scenarios seeded');
};

module.exports = run;
