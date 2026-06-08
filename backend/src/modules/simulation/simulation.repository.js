const { pool } = require('../../config/database');

const findAllScenarios = async ({ isActive = true } = {}) => {
  const { rows } = await pool.query(`
    SELECT
      s.id,
      s.name,
      s.description,
      s.config,
      s.status,
      s.is_active    AS "isActive",
      s.client_id    AS "clientId",
      c.name         AS "clientName",
      COALESCE(
        jsonb_object_agg(sc.param_key, sc.param_value)
        FILTER (WHERE sc.param_key IS NOT NULL),
        '{}'::jsonb
      ) AS params
    FROM simulation_scenarios s
    LEFT JOIN clients c ON c.id = s.client_id
    LEFT JOIN simulation_config sc ON sc.scenario_id = s.id
    WHERE s.is_active = $1
    GROUP BY s.id, c.name
    ORDER BY s.client_id NULLS LAST, s.name
  `, [isActive]);
  return rows;
};

const findScenarioById = async (id) => {
  const { rows } = await pool.query(`
    SELECT
      s.id,
      s.name,
      s.description,
      s.config,
      s.status,
      s.is_active    AS "isActive",
      s.client_id    AS "clientId",
      c.name         AS "clientName",
      COALESCE(
        jsonb_object_agg(sc.param_key, sc.param_value)
        FILTER (WHERE sc.param_key IS NOT NULL),
        '{}'::jsonb
      ) AS params
    FROM simulation_scenarios s
    LEFT JOIN clients c ON c.id = s.client_id
    LEFT JOIN simulation_config sc ON sc.scenario_id = s.id
    WHERE s.id = $1
    GROUP BY s.id, c.name
  `, [id]);
  return rows[0] ?? null;
};

const updateScenarioStatus = async (id, status) => {
  const { rows } = await pool.query(
    `UPDATE simulation_scenarios SET status = $1 WHERE id = $2 RETURNING id, name, status`,
    [status, id]
  );
  return rows[0] ?? null;
};

module.exports = { findAllScenarios, findScenarioById, updateScenarioStatus };
