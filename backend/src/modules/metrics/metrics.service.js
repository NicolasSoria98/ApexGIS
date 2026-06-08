const AppError = require('../../shared/errors/AppError');
const repo     = require('./metrics.repository');

// Métricas donde un valor más alto es mejor (para calcular dirección del trend)
const HIGHER_IS_BETTER = new Set(['SLA_COMPLIANCE', 'CSAT', 'FCR', 'VOLUME']);

const calcTrend = (key, recentAvg, olderAvg) => {
  if (recentAvg == null || olderAvg == null || olderAvg === 0) return 'stable';
  const changePct = ((recentAvg - olderAvg) / olderAvg) * 100;
  if (Math.abs(changePct) < 1.5) return 'stable';
  const improving = HIGHER_IS_BETTER.has(key)
    ? changePct > 0
    : changePct < 0;
  return improving ? 'improving' : 'declining';
};

// ── Summary — DOD: toda la agregación ocurre en PostgreSQL ──────────────────
const getSummary = async ({ clientId, days = 30 } = {}) => {
  const to   = new Date();
  const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000);

  const fromISO = from.toISOString();
  const toISO   = to.toISOString();
  const id      = clientId ? parseInt(clientId, 10) : null;

  const [rawKpis, trend, channels, topics] = await Promise.all([
    repo.getKpiSummary(id, fromISO, toISO),
    repo.getTrendPivot(id, fromISO, toISO),
    repo.getChannelBreakdown(id, fromISO, toISO),
    repo.getTopicBreakdown(id, fromISO, toISO),
  ]);

  // Transformar KPIs a mapa indexado por clave
  const kpis = {};
  for (const row of rawKpis) {
    kpis[row.metric_key] = {
      avg:       parseFloat(row.avg_value),
      min:       parseFloat(row.min_value),
      max:       parseFloat(row.max_value),
      recentAvg: row.recent_avg != null ? parseFloat(row.recent_avg) : null,
      olderAvg:  row.older_avg  != null ? parseFloat(row.older_avg)  : null,
      unit:      row.unit,
      trend:     calcTrend(row.metric_key, row.recent_avg, row.older_avg),
    };
  }

  // Normalizar tipos de la serie temporal
  const trendNormalized = trend.map((row) => ({
    day:            row.day,
    VOLUME:         row.VOLUME         != null ? parseFloat(row.VOLUME)         : null,
    AHT:            row.AHT            != null ? parseFloat(row.AHT)            : null,
    SLA_COMPLIANCE: row.SLA_COMPLIANCE != null ? parseFloat(row.SLA_COMPLIANCE) : null,
    CSAT:           row.CSAT           != null ? parseFloat(row.CSAT)           : null,
    ABANDON_RATE:   row.ABANDON_RATE   != null ? parseFloat(row.ABANDON_RATE)   : null,
    FCR:            row.FCR            != null ? parseFloat(row.FCR)            : null,
  }));

  return {
    period: {
      from: fromISO.slice(0, 10),
      to:   toISO.slice(0, 10),
      days,
    },
    kpis,
    trend:    trendNormalized,
    channels: channels.map((c) => ({
      channelCode:         c.channel_code,
      channelName:         c.channel_name,
      total:               parseInt(c.total, 10),
      avgDurationSeconds:  c.avg_duration_seconds != null ? parseFloat(c.avg_duration_seconds) : null,
      pct:                 parseFloat(c.pct),
    })),
    topics: topics.map((t) => ({
      topic: t.topic,
      total: parseInt(t.total, 10),
      pct:   parseFloat(t.pct),
    })),
  };
};

const getAll = async (filters) => {
  return repo.findAll(filters);
};

const create = async (data) => {
  return repo.create(data);
};

module.exports = { getSummary, getAll, create };
