const AppError = require('../../shared/errors/AppError');
const repo     = require('./geography.repository');

// ─── Existing endpoints ───────────────────────────────────────────────────────
const getRegions = async () => repo.findAllRegions();

const getProvinces = async ({ geo } = {}) =>
  repo.findAllProvinces({ includeGeo: geo === 'true' });

const getProvinceById = async (id, { geo } = {}) => {
  const province = await repo.findProvinceById(id, { includeGeo: geo === 'true' });
  if (!province) throw new AppError('Province not found', 404, 'NOT_FOUND');
  return province;
};

// ─── Heatmap helpers ──────────────────────────────────────────────────────────
const avg = (arr) => arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : null;
const round1 = (v) => v != null ? Math.round(v * 10) / 10 : null;
const round2 = (v) => v != null ? Math.round(v * 100) / 100 : null;

// Generates 3–6 human-readable insights from province analytics data
const generateInsights = (provinces, national) => {
  const active = provinces.filter((p) => p.volume > 0);
  if (active.length === 0) return ['No hay datos territoriales para el período seleccionado.'];

  const insights = [];

  // Top province by volume
  const topVol = active[0]; // already sorted DESC by volume
  if (topVol.nationalShare >= 10) {
    insights.push(
      `${topVol.province} concentra el ${topVol.nationalShare}% del volumen nacional.`
    );
  }

  // Province with best SLA
  const bySla = [...active].filter((p) => p.sla != null).sort((a, b) => b.sla - a.sla);
  if (bySla.length > 0) {
    insights.push(
      `${bySla[0].province} registra el SLA más alto del período (${bySla[0].sla}%).`
    );
  }

  // Province with best CSAT
  const byCsat = [...active].filter((p) => p.csat != null).sort((a, b) => b.csat - a.csat);
  if (byCsat.length > 0) {
    insights.push(
      `${byCsat[0].province} lidera en satisfacción del cliente (CSAT ${byCsat[0].csat}/5).`
    );
  }

  // Province with best FCR
  const byFcr = [...active].filter((p) => p.fcr != null).sort((a, b) => b.fcr - a.fcr);
  if (byFcr.length > 0) {
    insights.push(
      `${byFcr[0].province} tiene el mejor índice de resolución en primer contacto (${byFcr[0].fcr}%).`
    );
  }

  // Province with highest abandonment (worst — worth flagging)
  const byAbandon = [...active]
    .filter((p) => p.abandonRate != null)
    .sort((a, b) => b.abandonRate - a.abandonRate);
  if (byAbandon.length > 0 && byAbandon[0].abandonRate > 5) {
    insights.push(
      `${byAbandon[0].province} presenta el mayor índice de abandono del período (${byAbandon[0].abandonRate}%).`
    );
  }

  // Region with highest combined volume
  const regionVolume = {};
  active.forEach((p) => {
    if (!p.region) return;
    regionVolume[p.region] = (regionVolume[p.region] || 0) + p.volume;
  });
  const topRegion = Object.entries(regionVolume).sort((a, b) => b[1] - a[1])[0];
  if (topRegion && national.totalVolume > 0) {
    const share = Math.round((topRegion[1] / national.totalVolume) * 100);
    if (share >= 5 && topRegion[0] !== topVol.region) {
      insights.push(
        `La región ${topRegion[0]} representa el ${share}% del tráfico total.`
      );
    }
  }

  return insights.slice(0, 5);
};

// Builds top-5 / bottom-5 lists per KPI metric
const getTopBottom = (provinces, n = 5) => {
  const active = provinces.filter((p) => p.volume > 0);
  const slim   = (p) => ({ province: p.province, region: p.region, value: p[metric], volume: p.volume });

  const result = {};
  const METRICS = [
    { key: 'volume',      sorter: (a, b) => b.volume      - a.volume,      getter: (p) => p.volume      },
    { key: 'sla',         sorter: (a, b) => b.sla         - a.sla,         getter: (p) => p.sla         },
    { key: 'csat',        sorter: (a, b) => b.csat        - a.csat,        getter: (p) => p.csat        },
    { key: 'aht',         sorter: (a, b) => a.aht         - b.aht,         getter: (p) => p.aht         },
    { key: 'abandonRate', sorter: (a, b) => a.abandonRate - b.abandonRate, getter: (p) => p.abandonRate },
    { key: 'fcr',         sorter: (a, b) => b.fcr         - a.fcr,         getter: (p) => p.fcr         },
  ];

  for (const { key, sorter, getter } of METRICS) {
    // eslint-disable-next-line no-shadow
    const metric = key;
    const withVal = active.filter((p) => getter(p) != null);
    const sorted  = [...withVal].sort(sorter);
    result[key] = {
      top:    sorted.slice(0, n).map((p) => ({ province: p.province, region: p.region, value: getter(p) })),
      bottom: sorted.slice(-n).reverse().map((p) => ({ province: p.province, region: p.region, value: getter(p) })),
    };
  }

  return result;
};

// ─── Heatmap endpoint ─────────────────────────────────────────────────────────
// Merges the cached GeoJSON (province polygons) with per-province KPI
// aggregations.  Returns a single GeoJSON FeatureCollection whose feature
// properties carry all analytics data so the frontend needs only one request.
const getHeatmap = async (clientId, days = 30) => {
  // 1. Analytics query (fast: no geometry, no simplification)
  const rows = await repo.getHeatmapData(clientId, days);

  // 2. GeoJSON polygons from cache (computed once per process)
  const geojson = await repo.findAllProvinces({ includeGeo: true });

  // 3. Index analytics by province id for O(1) merge
  const dataById = new Map(rows.map((r) => [r.provinceId, r]));

  // 4. Embed analytics into each GeoJSON feature's properties
  const features = geojson.features.map((f) => {
    const d = dataById.get(f.properties.id) ?? {};
    return {
      ...f,
      properties: {
        ...f.properties,
        volume:       d.volume       ?? 0,
        sla:          d.sla          ?? null,
        csat:         d.csat         ?? null,
        aht:          d.aht          ?? null,
        abandonRate:  d.abandonRate  ?? null,
        fcr:          d.fcr          ?? null,
        nationalShare: d.nationalShare ?? 0,
        rankings: {
          volume:      d.rankVolume  ?? null,
          sla:         d.rankSla     ?? null,
          csat:        d.rankCsat    ?? null,
          aht:         d.rankAht     ?? null,
          abandonRate: d.rankAbandon ?? null,
          fcr:         d.rankFcr     ?? null,
        },
      },
    };
  });

  // 5. National summary
  const active = rows.filter((r) => r.volume > 0);
  const national = {
    totalVolume:    rows.reduce((s, r) => s + r.volume, 0),
    avgSla:         round1(avg(active.filter((r) => r.sla         != null).map((r) => r.sla))),
    avgCsat:        round2(avg(active.filter((r) => r.csat        != null).map((r) => r.csat))),
    avgAht:         round1(avg(active.filter((r) => r.aht         != null).map((r) => r.aht))),
    avgAbandonRate: round1(avg(active.filter((r) => r.abandonRate != null).map((r) => r.abandonRate))),
    avgFcr:         round1(avg(active.filter((r) => r.fcr         != null).map((r) => r.fcr))),
    activeProvinces: active.length,
    totalProvinces:  rows.length,
  };

  // 6. Insights + top/bottom (pre-phase 2 dual-KPI architecture:
  //    topBottom carries all 6 metrics; the frontend selects which to show)
  const insights  = generateInsights(rows, national);
  const topBottom = getTopBottom(rows);

  return {
    period: {
      days,
      from: new Date(Date.now() - days * 86400000).toISOString().slice(0, 10),
      to:   new Date().toISOString().slice(0, 10),
    },
    geojson:  { type: 'FeatureCollection', features },
    national,
    insights,
    topBottom,
  };
};

module.exports = { getRegions, getProvinces, getProvinceById, getHeatmap };
