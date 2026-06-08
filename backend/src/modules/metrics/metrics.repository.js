const { pool } = require('../../config/database');

// ── KPI summary con comparación entre mitad reciente y anterior del período ──
const getKpiSummary = async (clientId, from, to) => {
  const mid = new Date((new Date(from).getTime() + new Date(to).getTime()) / 2).toISOString();

  const clientFilter = clientId ? 'AND client_id = $1' : '';
  const params = clientId ? [clientId, from, to, mid] : [from, to, mid];
  const offset = clientId ? 1 : 0;

  const { rows } = await pool.query(
    `SELECT
       metric_key,
       unit,
       ROUND(AVG(metric_value)::numeric, 2)                                        AS avg_value,
       ROUND(MIN(metric_value)::numeric, 2)                                        AS min_value,
       ROUND(MAX(metric_value)::numeric, 2)                                        AS max_value,
       ROUND(AVG(CASE WHEN period_start >= $${offset + 3} THEN metric_value END)::numeric, 2) AS recent_avg,
       ROUND(AVG(CASE WHEN period_start <  $${offset + 3} THEN metric_value END)::numeric, 2) AS older_avg
     FROM metrics
     WHERE period_start >= $${offset + 1}
       AND period_start <  $${offset + 2}
       ${clientFilter}
     GROUP BY metric_key, unit
     ORDER BY metric_key`,
    params
  );
  return rows;
};

// ── Serie temporal pivotada (una fila por día, todas las métricas como columnas) ──
const getTrendPivot = async (clientId, from, to) => {
  const clientFilter = clientId ? 'AND client_id = $1' : '';
  const params = clientId ? [clientId, from, to] : [from, to];
  const offset = clientId ? 1 : 0;

  const { rows } = await pool.query(
    `SELECT
       TO_CHAR(DATE_TRUNC('day', period_start), 'YYYY-MM-DD') AS day,
       MAX(CASE WHEN metric_key = 'VOLUME'         THEN metric_value END) AS "VOLUME",
       MAX(CASE WHEN metric_key = 'AHT'            THEN metric_value END) AS "AHT",
       MAX(CASE WHEN metric_key = 'SLA_COMPLIANCE' THEN metric_value END) AS "SLA_COMPLIANCE",
       MAX(CASE WHEN metric_key = 'CSAT'           THEN metric_value END) AS "CSAT",
       MAX(CASE WHEN metric_key = 'ABANDON_RATE'   THEN metric_value END) AS "ABANDON_RATE",
       MAX(CASE WHEN metric_key = 'FCR'            THEN metric_value END) AS "FCR"
     FROM metrics
     WHERE period_start >= $${offset + 1}
       AND period_start <  $${offset + 2}
       ${clientFilter}
     GROUP BY DATE_TRUNC('day', period_start)
     ORDER BY day`,
    params
  );
  return rows;
};

// ── Desglose por canal de contacto ──────────────────────────────────────────
const getChannelBreakdown = async (clientId, from, to) => {
  const clientFilter = clientId ? 'AND c.client_id = $1' : '';
  const params = clientId ? [clientId, from, to] : [from, to];
  const offset = clientId ? 1 : 0;

  const { rows } = await pool.query(
    `SELECT
       cc.code                                                   AS channel_code,
       cc.name                                                   AS channel_name,
       COUNT(*)                                                  AS total,
       ROUND(AVG(c.duration_seconds)::numeric, 0)               AS avg_duration_seconds,
       ROUND(COUNT(*)::numeric * 100 / SUM(COUNT(*)) OVER (), 1) AS pct
     FROM contacts c
     JOIN contact_channels cc ON cc.id = c.channel_id
     WHERE c.started_at >= $${offset + 1}
       AND c.started_at <  $${offset + 2}
       ${clientFilter}
     GROUP BY cc.id, cc.code, cc.name
     ORDER BY total DESC`,
    params
  );
  return rows;
};

// ── Desglose por motivo de contacto (metadata->>'topic') ────────────────────
const getTopicBreakdown = async (clientId, from, to) => {
  const clientFilter = clientId ? 'AND client_id = $1' : '';
  const params = clientId ? [clientId, from, to] : [from, to];
  const offset = clientId ? 1 : 0;

  const { rows } = await pool.query(
    `SELECT
       metadata->>'topic'                                         AS topic,
       COUNT(*)                                                   AS total,
       ROUND(COUNT(*)::numeric * 100 / SUM(COUNT(*)) OVER (), 1) AS pct
     FROM contacts
     WHERE started_at >= $${offset + 1}
       AND started_at <  $${offset + 2}
       AND metadata->>'topic' IS NOT NULL
       ${clientFilter}
     GROUP BY topic
     ORDER BY total DESC
     LIMIT 10`,
    params
  );
  return rows;
};

// ── Listado raw de métricas ─────────────────────────────────────────────────
const findAll = async ({ clientId, metricKey, from, to } = {}) => {
  const conditions = [];
  const values     = [];

  if (clientId)  { conditions.push(`client_id  = $${values.length + 1}`); values.push(clientId);  }
  if (metricKey) { conditions.push(`metric_key = $${values.length + 1}`); values.push(metricKey); }
  if (from)      { conditions.push(`period_start >= $${values.length + 1}`); values.push(from);   }
  if (to)        { conditions.push(`period_end   <= $${values.length + 1}`); values.push(to);     }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await pool.query(
    `SELECT id, client_id, metric_key, metric_value, unit, period_start, period_end, created_at
     FROM metrics ${where}
     ORDER BY period_start DESC
     LIMIT 500`,
    values
  );
  return rows;
};

const create = async ({ clientId, metricKey, metricValue, unit, periodStart, periodEnd, metadata }) => {
  const { rows } = await pool.query(
    `INSERT INTO metrics (client_id, metric_key, metric_value, unit, period_start, period_end, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [clientId, metricKey, metricValue, unit ?? null, periodStart ?? null, periodEnd ?? null, metadata ?? {}]
  );
  return rows[0];
};

module.exports = { getKpiSummary, getTrendPivot, getChannelBreakdown, getTopicBreakdown, findAll, create };
