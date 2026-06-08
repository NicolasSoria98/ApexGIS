const { pool } = require('../../config/database');

// In-memory cache for the GeoJSON response (~1MB, computed once per process)
let _geoCache   = null;
let _geoCacheAt = 0;
const GEO_TTL   = 60 * 60 * 1000; // 1 hour

const findAllRegions = async () => {
  const { rows } = await pool.query(`
    SELECT
      r.id,
      r.name,
      r.code,
      COALESCE(
        json_agg(
          json_build_object('id', p.id, 'name', p.name, 'code', p.code)
          ORDER BY p.name
        ) FILTER (WHERE p.id IS NOT NULL),
        '[]'::json
      ) AS provinces
    FROM regions r
    LEFT JOIN provinces p ON p.region_id = r.id
    GROUP BY r.id, r.name, r.code
    ORDER BY r.name
  `);
  return rows;
};

const findAllProvinces = async ({ includeGeo = false } = {}) => {
  if (includeGeo) {
    const now = Date.now();
    if (_geoCache && now - _geoCacheAt < GEO_TTL) return _geoCache;

    const { rows } = await pool.query(`
      SELECT json_build_object(
        'type', 'FeatureCollection',
        'features', COALESCE(
          json_agg(feat ORDER BY pname),
          '[]'::json
        )
      ) AS result
      FROM (
        SELECT
          json_build_object(
            'type',     'Feature',
            'geometry', ST_AsGeoJSON(
                          ST_SimplifyPreserveTopology(p.geometry, 0.005)
                        )::json,
            'properties', json_build_object(
              'id',         p.id,
              'name',       p.name,
              'code',       p.code,
              'regionId',   p.region_id,
              'regionName', r.name
            )
          ) AS feat,
          p.name AS pname
        FROM provinces p
        LEFT JOIN regions r ON r.id = p.region_id
        WHERE p.geometry IS NOT NULL
      ) sub
    `);
    _geoCache   = rows[0]?.result ?? { type: 'FeatureCollection', features: [] };
    _geoCacheAt = Date.now();
    return _geoCache;
  }

  const { rows } = await pool.query(`
    SELECT
      p.id,
      p.name,
      p.code,
      p.region_id    AS "regionId",
      r.name         AS "regionName"
    FROM provinces p
    LEFT JOIN regions r ON r.id = p.region_id
    ORDER BY p.name
  `);
  return rows;
};

const findProvinceById = async (id, { includeGeo = false } = {}) => {
  if (includeGeo) {
    const { rows } = await pool.query(`
      SELECT
        p.id,
        p.name,
        p.code,
        p.region_id              AS "regionId",
        r.name                   AS "regionName",
        ST_AsGeoJSON(p.geometry) AS geometry
      FROM provinces p
      LEFT JOIN regions r ON r.id = p.region_id
      WHERE p.id = $1
    `, [id]);
    if (!rows[0]) return null;
    const row = rows[0];
    return {
      type: 'Feature',
      geometry:   row.geometry ? JSON.parse(row.geometry) : null,
      properties: { id: row.id, name: row.name, code: row.code, regionId: row.regionId, regionName: row.regionName },
    };
  }

  const { rows } = await pool.query(`
    SELECT
      p.id,
      p.name,
      p.code,
      p.region_id  AS "regionId",
      r.name       AS "regionName"
    FROM provinces p
    LEFT JOIN regions r ON r.id = p.region_id
    WHERE p.id = $1
  `, [id]);
  return rows[0] ?? null;
};

// ─── Heatmap: aggregate contacts KPIs per province ───────────────────────────
// Returns one row per province (all 24, even those with 0 contacts).
// Ranks are computed via window functions so the service layer can build
// top/bottom lists and insights without further sorting.
const getHeatmapData = async (clientId, days = 30) => {
  // Build parameterized query conditionally to avoid `col = NULL` anti-pattern
  const clientFilter = clientId ? 'AND c.client_id = $2' : '';
  const params       = clientId ? [days, clientId]       : [days];

  const { rows } = await pool.query(`
    WITH
      date_range AS (
        SELECT
          NOW() - ($1::int || ' days')::INTERVAL AS from_dt,
          NOW()                                   AS to_dt
      ),
      agg AS (
        SELECT
          c.province_id,
          COUNT(*)::int                                                                                          AS volume,
          ROUND(AVG(c.duration_seconds)
                FILTER (WHERE c.duration_seconds IS NOT NULL)::numeric, 0)::int                                 AS aht,
          ROUND(AVG((c.metadata->>'csat')::float)
                FILTER (WHERE c.metadata->>'csat' IS NOT NULL)::numeric, 2)::float4                             AS csat,
          ROUND(AVG(CASE WHEN (c.metadata->>'sla_met')::boolean THEN 100.0 ELSE 0.0 END)::numeric, 1)::float4  AS sla,
          ROUND(AVG(CASE WHEN (c.metadata->>'fcr')::boolean     THEN 100.0 ELSE 0.0 END)::numeric, 1)::float4  AS fcr,
          ROUND(AVG(CASE WHEN (c.metadata->>'abandoned')::boolean THEN 100.0 ELSE 0.0 END)::numeric, 1)::float4 AS abandon_rate
        FROM contacts c, date_range dr
        WHERE c.province_id  IS NOT NULL
          AND c.started_at   >= dr.from_dt
          AND c.started_at   <  dr.to_dt
          ${clientFilter}
        GROUP BY c.province_id
      ),
      nat AS (
        SELECT COALESCE(SUM(volume), 0) AS total FROM agg
      ),
      ranked AS (
        SELECT
          p.id                                                                  AS "provinceId",
          p.name                                                                AS province,
          p.code                                                                AS "provinceCode",
          r.name                                                                AS region,
          COALESCE(a.volume, 0)                                                 AS volume,
          a.sla,
          a.csat,
          a.aht,
          a.abandon_rate                                                         AS "abandonRate",
          a.fcr,
          CASE WHEN n.total > 0
            THEN ROUND(COALESCE(a.volume,0)::numeric * 100.0 / n.total, 1)::float4
            ELSE 0::float4
          END                                                                   AS "nationalShare",
          -- Rankings: for "higher is better" metrics, DESC wins get rank 1
          -- For AHT / abandon, ASC wins get rank 1 (lower = better)
          RANK() OVER (ORDER BY COALESCE(a.volume, -1)       DESC)::int         AS "rankVolume",
          RANK() OVER (ORDER BY COALESCE(a.sla,    -1)       DESC)::int         AS "rankSla",
          RANK() OVER (ORDER BY COALESCE(a.csat,   -1)       DESC)::int         AS "rankCsat",
          RANK() OVER (ORDER BY COALESCE(a.aht,    99999)    ASC )::int         AS "rankAht",
          RANK() OVER (ORDER BY COALESCE(a.abandon_rate, 99999) ASC)::int       AS "rankAbandon",
          RANK() OVER (ORDER BY COALESCE(a.fcr,    -1)       DESC)::int         AS "rankFcr"
        FROM provinces p
        LEFT JOIN regions r ON r.id = p.region_id
        LEFT JOIN agg a     ON a.province_id = p.id
        CROSS JOIN nat n
        WHERE p.geometry IS NOT NULL
      )
    SELECT * FROM ranked ORDER BY volume DESC, province ASC
  `, params);

  return rows;
};

module.exports = { findAllRegions, findAllProvinces, findProvinceById, getHeatmapData };
