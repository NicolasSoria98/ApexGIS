import { useState, useEffect } from 'react';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import TrendingFlatIcon from '@mui/icons-material/TrendingFlat';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartTooltip,
} from 'recharts';
import PageTitle from '../../components/common/PageTitle';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import metricsService from '../../services/metricsService';
import { KPI_META, formatKpi, fmtDay } from '../../utils/metrics';

// ─── Icono de tendencia ───────────────────────────────────────────────────────
const TrendIcon = ({ trend, size = 'small' }) => {
  if (trend === 'improving') return <TrendingUpIcon fontSize={size} sx={{ color: 'success.main' }} />;
  if (trend === 'declining') return <TrendingDownIcon fontSize={size} sx={{ color: 'error.main' }} />;
  return <TrendingFlatIcon fontSize={size} sx={{ color: 'text.disabled' }} />;
};

// ─── KPI Card ─────────────────────────────────────────────────────────────────
const KpiCard = ({ metricKey, kpi }) => {
  if (!kpi) return null;
  const meta   = KPI_META[metricKey] ?? { label: metricKey, unit: '' };
  const change = kpi.recentAvg != null && kpi.olderAvg != null && kpi.olderAvg !== 0
    ? (((kpi.recentAvg - kpi.olderAvg) / kpi.olderAvg) * 100).toFixed(1)
    : null;

  return (
    <Paper sx={{ p: 2.5, height: '100%' }}>
      <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
        {meta.label}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, mb: 1 }}>
        <Typography variant="h4" fontWeight={700} color="text.primary">
          {formatKpi(metricKey, kpi.avg)}
        </Typography>
        <Typography variant="body2" color="text.secondary">{meta.unit}</Typography>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <TrendIcon trend={kpi.trend} />
        {change != null && (
          <Typography
            variant="caption"
            color={kpi.trend === 'improving' ? 'success.main' : kpi.trend === 'declining' ? 'error.main' : 'text.disabled'}
          >
            {change > 0 ? '+' : ''}{change}% vs período anterior
          </Typography>
        )}
      </Box>
      <Divider sx={{ my: 1.5 }} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
        <Typography variant="caption" color="text.disabled">
          Mín {formatKpi(metricKey, kpi.min)}
        </Typography>
        <Typography variant="caption" color="text.disabled">
          Máx {formatKpi(metricKey, kpi.max)}
        </Typography>
      </Box>
    </Paper>
  );
};

// ─── Tooltip personalizado para Recharts ─────────────────────────────────────
const ChartTooltip = ({ active, payload, label, unit }) => {
  if (!active || !payload?.length) return null;
  return (
    <Paper sx={{ p: 1.5, border: '1px solid', borderColor: 'divider', minWidth: 120 }} elevation={4}>
      <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
        {label}
      </Typography>
      {payload.map((p) => (
        <Box key={p.dataKey} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
          <Typography variant="caption" sx={{ color: p.color }}>{p.name}</Typography>
          <Typography variant="caption" fontWeight={700} color="text.primary">
            {p.value != null ? `${p.value}${unit ?? ''}` : '—'}
          </Typography>
        </Box>
      ))}
    </Paper>
  );
};

const CHART_COLORS = {
  SLA_COMPLIANCE: '#1565C0',
  VOLUME:         '#0288D1',
};

// ─── ExecutiveDashboardPage ───────────────────────────────────────────────────
const ExecutiveDashboardPage = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    metricsService.getSummary({ days: 30 })
      .then(setSummary)
      .catch(() => setError('No se pudo cargar el resumen de métricas.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  const { kpis = {}, trend = [], channels = [], period } = summary ?? {};
  const tickFormatter = (val, idx) => idx % 5 === 0 ? fmtDay(val) : '';

  return (
    <Box>
      <PageTitle
        title="Dashboard Ejecutivo"
        subtitle={
          period
            ? `${period.days} días · ${period.from} → ${period.to}`
            : 'Resumen de alto nivel'
        }
      />

      {error && (
        <Typography color="error.main" variant="body2" sx={{ mb: 2 }}>{error}</Typography>
      )}

      {/* ── KPI cards ─────────────────────────────────────────────────────── */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {['VOLUME', 'SLA_COMPLIANCE', 'CSAT', 'AHT'].map((key) => (
          <Grid key={key} size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard metricKey={key} kpi={kpis[key]} />
          </Grid>
        ))}
      </Grid>

      {/* ── Gráficos ──────────────────────────────────────────────────────── */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {/* Tendencia SLA */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="subtitle2" fontWeight={600} color="text.primary" gutterBottom>
              Nivel de servicio — últimos 30 días (%)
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
                <YAxis
                  domain={[50, 100]}
                  tick={{ fill: '#7a8fa6', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <RechartTooltip
                  content={<ChartTooltip unit="%" />}
                  cursor={{ stroke: 'rgba(255,255,255,0.1)' }}
                />
                <Line
                  type="monotone"
                  dataKey="SLA_COMPLIANCE"
                  name="SLA"
                  stroke={CHART_COLORS.SLA_COMPLIANCE}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* KPIs adicionales */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2.5, height: '100%' }}>
            <Typography variant="subtitle2" fontWeight={600} color="text.primary" gutterBottom>
              Métricas adicionales
            </Typography>
            {[
              { key: 'ABANDON_RATE', label: 'Abandono' },
              { key: 'FCR',          label: 'Resolución (FCR)' },
            ].map(({ key, label }) => {
              const kpi = kpis[key];
              if (!kpi) return null;
              return (
                <Box key={key} sx={{ mb: 2.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2" color="text.secondary">{label}</Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <TrendIcon trend={kpi.trend} />
                      <Typography variant="body2" fontWeight={700} color="text.primary">
                        {formatKpi(key, kpi.avg)}%
                      </Typography>
                    </Box>
                  </Box>
                  <Box
                    sx={{
                      height: 6, borderRadius: 3, bgcolor: 'divider', overflow: 'hidden',
                    }}
                  >
                    <Box
                      sx={{
                        height: '100%',
                        width: `${Math.min(kpi.avg, 100)}%`,
                        bgcolor: kpi.trend === 'improving' ? 'success.main' : kpi.trend === 'declining' ? 'error.main' : 'primary.main',
                        borderRadius: 3,
                        transition: 'width 0.6s ease',
                      }}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                    <Typography variant="caption" color="text.disabled">Mín {kpi.min}%</Typography>
                    <Typography variant="caption" color="text.disabled">Máx {kpi.max}%</Typography>
                  </Box>
                </Box>
              );
            })}
          </Paper>
        </Grid>
      </Grid>

      {/* ── Volumen diario + Desglose por canal ──────────────────────────── */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="subtitle2" fontWeight={600} color="text.primary" gutterBottom>
              Volumen diario de contactos
            </Typography>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={trend} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis
                  dataKey="day"
                  tickFormatter={tickFormatter}
                  tick={{ fill: '#7a8fa6', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: '#7a8fa6', fontSize: 11 }} axisLine={false} tickLine={false} />
                <RechartTooltip
                  content={<ChartTooltip unit="" />}
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                />
                <Bar dataKey="VOLUME" name="Contactos" fill={CHART_COLORS.VOLUME} radius={[2, 2, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Paper sx={{ p: 2.5, height: '100%' }}>
            <Typography variant="subtitle2" fontWeight={600} color="text.primary" gutterBottom>
              Desglose por canal
            </Typography>
            {channels.length === 0 ? (
              <Typography variant="body2" color="text.disabled">Sin datos de contactos.</Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Canal</TableCell>
                    <TableCell align="right">Contactos</TableCell>
                    <TableCell align="right">%</TableCell>
                    <TableCell align="right">TMO (s)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {channels.map((c) => (
                    <TableRow key={c.channelCode} hover>
                      <TableCell>
                        <Typography variant="body2" color="text.primary">{c.channelName}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2">{c.total.toLocaleString('es-AR')}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Chip label={`${c.pct}%`} size="small" variant="outlined" sx={{ fontSize: '0.7rem' }} />
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" color="text.secondary">
                          {c.avgDurationSeconds != null ? Math.round(c.avgDurationSeconds) : '—'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ExecutiveDashboardPage;
