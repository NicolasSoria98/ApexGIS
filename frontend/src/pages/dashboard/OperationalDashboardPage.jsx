import { useState, useEffect } from 'react';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import TrendingFlatIcon from '@mui/icons-material/TrendingFlat';
import {
  ResponsiveContainer, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartTooltip,
} from 'recharts';
import PageTitle from '../../components/common/PageTitle';
import GeoHeatmap from '../../components/geo/GeoHeatmap';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import metricsService from '../../services/metricsService';
import { KPI_META, formatKpi, fmtDay } from '../../utils/metrics';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const TrendIcon = ({ trend }) => {
  if (trend === 'improving') return <TrendingUpIcon fontSize="small" sx={{ color: 'success.main' }} />;
  if (trend === 'declining') return <TrendingDownIcon fontSize="small" sx={{ color: 'error.main' }} />;
  return <TrendingFlatIcon fontSize="small" sx={{ color: 'text.disabled' }} />;
};

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <Paper sx={{ p: 1.5, border: '1px solid', borderColor: 'divider' }} elevation={4}>
      <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
        {label}
      </Typography>
      {payload.map((p) => (
        <Box key={p.dataKey} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
          <Typography variant="caption" sx={{ color: p.color }}>{p.name}</Typography>
          <Typography variant="caption" fontWeight={700} color="text.primary">
            {p.value != null ? p.value : '—'}
          </Typography>
        </Box>
      ))}
    </Paper>
  );
};

// ─── KPI Card compacta ────────────────────────────────────────────────────────
const KpiCard = ({ metricKey, kpi }) => {
  if (!kpi) return null;
  const meta = KPI_META[metricKey] ?? { label: metricKey, unit: '' };
  return (
    <Paper sx={{ p: 2.5 }}>
      <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
        {meta.label}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
        <Typography variant="h4" fontWeight={700} color="text.primary">
          {formatKpi(metricKey, kpi.avg)}
        </Typography>
        <Typography variant="body2" color="text.secondary">{meta.unit}</Typography>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
        <TrendIcon trend={kpi.trend} />
        <Typography
          variant="caption"
          color={kpi.trend === 'improving' ? 'success.main' : kpi.trend === 'declining' ? 'error.main' : 'text.disabled'}
        >
          {kpi.trend === 'improving' ? 'Mejorando' : kpi.trend === 'declining' ? 'Empeorando' : 'Estable'}
        </Typography>
      </Box>
    </Paper>
  );
};

// ─── OperationalDashboardPage ─────────────────────────────────────────────────
const OperationalDashboardPage = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    metricsService.getSummary({ days: 30 })
      .then(setSummary)
      .catch(() => setError('No se pudo cargar las métricas operacionales.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  const { kpis = {}, trend = [], topics = [], period } = summary ?? {};
  const tickFormatter = (val, idx) => idx % 5 === 0 ? fmtDay(val) : '';

  return (
    <Box>
      <PageTitle
        title="Dashboard Operacional"
        subtitle={
          period
            ? `${period.days} días · ${period.from} → ${period.to}`
            : 'Estado operativo del centro de contacto'
        }
      />

      {error && (
        <Typography color="error.main" variant="body2" sx={{ mb: 2 }}>{error}</Typography>
      )}

      {/* ── KPI row ───────────────────────────────────────────────────────── */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {['AHT', 'ABANDON_RATE', 'FCR', 'CSAT'].map((key) => (
          <Grid key={key} size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard metricKey={key} kpi={kpis[key]} />
          </Grid>
        ))}
      </Grid>

      {/* ── Gráfico TMO + abandono ───────────────────────────────────────────── */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="subtitle2" fontWeight={600} color="text.primary" gutterBottom>
              Evolución — TMO y Tasa de abandono (%)
            </Typography>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trend} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="day"
                  tickFormatter={tickFormatter}
                  tick={{ fill: '#7a8fa6', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: '#7a8fa6', fontSize: 11 }} axisLine={false} tickLine={false} />
                <RechartTooltip content={<ChartTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.08)' }} />
                <Line type="monotone" dataKey="ABANDON_RATE" name="Abandono %" stroke="#EF5350" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                <Line type="monotone" dataKey="FCR"          name="FCR %"      stroke="#26A69A" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* ── Mapa coroplético operacional ─────────────────────────────────────── */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12 }}>
          <Paper sx={{ overflow: 'hidden' }}>
            <GeoHeatmap days={30} mapHeight={380} />
          </Paper>
        </Grid>
      </Grid>

      {/* ── Motivos de contacto ───────────────────────────────────────────── */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="subtitle2" fontWeight={600} color="text.primary" gutterBottom>
              Principales motivos de contacto
            </Typography>
            {topics.length === 0 ? (
              <Typography variant="body2" color="text.disabled">Sin datos.</Typography>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 1 }}>
                {topics.slice(0, 8).map((t, i) => (
                  <Box key={i}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: '75%' }}>
                        {t.topic}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="caption" color="text.disabled">{t.pct}%</Typography>
                        <Typography variant="body2" fontWeight={600} color="text.primary">
                          {t.total.toLocaleString('es-AR')}
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={{ height: 4, borderRadius: 2, bgcolor: 'divider', overflow: 'hidden' }}>
                      <Box
                        sx={{
                          height: '100%',
                          width: `${t.pct}%`,
                          bgcolor: 'primary.main',
                          borderRadius: 2,
                          transition: 'width 0.5s ease',
                        }}
                      />
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 2.5, height: '100%' }}>
            <Typography variant="subtitle2" fontWeight={600} color="text.primary" gutterBottom>
              Resumen del período
            </Typography>
            <Divider sx={{ mb: 2 }} />
            {[
              { key: 'VOLUME',       label: 'Total de contactos (prom. diario)' },
              { key: 'AHT',          label: 'Tiempo medio de operación' },
              { key: 'SLA_COMPLIANCE', label: 'Cumplimiento de SLA' },
              { key: 'CSAT',         label: 'Satisfacción promedio' },
              { key: 'ABANDON_RATE', label: 'Tasa de abandono' },
              { key: 'FCR',          label: 'Resolución en primer contacto' },
            ].map(({ key, label }) => {
              const kpi  = kpis[key];
              const meta = KPI_META[key] ?? {};
              return (
                <Box
                  key={key}
                  sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1 }}
                >
                  <Typography variant="body2" color="text.secondary">{label}</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {kpi && <TrendIcon trend={kpi.trend} />}
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      {kpi ? `${formatKpi(key, kpi.avg)} ${meta.unit ?? ''}`.trim() : '—'}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default OperationalDashboardPage;
