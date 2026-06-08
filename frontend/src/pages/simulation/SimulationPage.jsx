import { useState, useEffect } from 'react';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import CircularProgress from '@mui/material/CircularProgress';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined';
import PageTitle from '../../components/common/PageTitle';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import simulationService from '../../services/simulationService';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const SCENARIO_META = {
  NORMAL_OPERATION:    { label: 'Operación Normal',     color: '#4CAF50' },
  HIGH_DEMAND:         { label: 'Alta Demanda',          color: '#FF9800' },
  REGIONAL_INCIDENT:   { label: 'Incidente Regional',   color: '#FF9800' },
  SATURATED_OPERATION: { label: 'Operación Saturada',   color: '#EF5350' },
  RECOVERY:            { label: 'Recuperación',          color: '#29B6F6' },
  EXCELLENT_OPERATION: { label: 'Operación Óptima',     color: '#66BB6A' },
  NEXO_BILLING_CYCLE:  { label: 'Cierre de Resumen',    color: '#1565C0' },
  NEXO_FRAUD_INCIDENT: { label: 'Incidente de Fraude',  color: '#EF5350' },
};

const scenarioLabel = (name) =>
  SCENARIO_META[name]?.label ?? name.replace(/_/g, ' ');

const scenarioColor = (name) =>
  SCENARIO_META[name]?.color ?? '#607D8B';

const STATUS_CFG = {
  OK:       { color: '#4CAF50', bg: 'rgba(76,175,80,0.12)',  Icon: CheckCircleOutlineIcon, label: 'SLA cumplido' },
  WARNING:  { color: '#FF9800', bg: 'rgba(255,152,0,0.12)',  Icon: WarningAmberIcon,       label: 'SLA bajo objetivo' },
  CRITICAL: { color: '#EF5350', bg: 'rgba(239,83,80,0.12)', Icon: ErrorOutlineIcon,        label: 'SLA crítico' },
};

const DEFAULT_FORM = {
  agentsAvailable:     25,
  volumePerHour:       45,
  ahtSeconds:          240,
  slaThresholdSeconds: 30,
  slaTargetPercent:    80,
};

const numParam = (params, key, fallback) => {
  const v = params?.[key];
  return v != null ? Number(v) : fallback;
};

// ─── Sub-components ───────────────────────────────────────────────────────────
const ResultCard = ({ label, value, unit, highlight = false }) => (
  <Paper sx={{
    p: 2, textAlign: 'center',
    border: highlight ? '1px solid' : 'none',
    borderColor: highlight ? 'primary.main' : 'transparent',
  }}>
    <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
      {label}
    </Typography>
    <Typography variant="h4" fontWeight={700} color={highlight ? 'primary.main' : 'text.primary'}>
      {value}
    </Typography>
    {unit && (
      <Typography variant="body2" color="text.secondary">{unit}</Typography>
    )}
  </Paper>
);

const SensitivityTable = ({ rows, target }) => (
  <Table size="small">
    <TableHead>
      <TableRow>
        <TableCell>Agentes</TableCell>
        <TableCell align="right">Utilización</TableCell>
        <TableCell align="right">P(espera)</TableCell>
        <TableCell align="right">Espera prom. (s)</TableCell>
        <TableCell align="right">SLA</TableCell>
        <TableCell align="center">¿Cumple {target}%?</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      {rows.map((row) => (
        <TableRow
          key={row.agents}
          sx={{
            bgcolor: row.isCurrent ? 'rgba(21,101,192,0.12)' : 'transparent',
            '&:hover': { bgcolor: row.isCurrent ? 'rgba(21,101,192,0.2)' : undefined },
          }}
        >
          <TableCell>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Typography variant="body2" fontWeight={row.isCurrent ? 700 : 400} color="text.primary">
                {row.agents}
              </Typography>
              {row.isCurrent && (
                <Chip label="actual" size="small" sx={{ fontSize: '0.6rem', height: 16, bgcolor: 'primary.main', color: '#fff' }} />
              )}
            </Box>
          </TableCell>
          <TableCell align="right">
            <Typography variant="body2" color={row.utilization > 85 ? 'error.main' : 'text.secondary'}>
              {row.utilization}%
            </Typography>
          </TableCell>
          <TableCell align="right">
            <Typography variant="body2" color={row.pWait > 50 ? 'error.main' : row.pWait > 20 ? 'warning.main' : 'text.secondary'}>
              {row.pWait}%
            </Typography>
          </TableCell>
          <TableCell align="right">
            <Typography variant="body2" color="text.secondary">{row.avgWait}</Typography>
          </TableCell>
          <TableCell align="right">
            <Typography variant="body2" fontWeight={row.isCurrent ? 700 : 400}
              color={row.meetsTarget ? 'success.main' : 'error.main'}>
              {row.sla}%
            </Typography>
          </TableCell>
          <TableCell align="center">
            {row.meetsTarget
              ? <CheckCircleOutlineIcon fontSize="small" sx={{ color: 'success.main' }} />
              : <ErrorOutlineIcon fontSize="small" sx={{ color: 'error.main' }} />
            }
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

// ─── SimulationPage ───────────────────────────────────────────────────────────
const SimulationPage = () => {
  const [scenarios,  setScenarios]  = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [selected,   setSelected]   = useState(null);
  const [form,       setForm]       = useState(DEFAULT_FORM);
  const [running,    setRunning]    = useState(false);
  const [results,    setResults]    = useState(null);
  const [error,      setError]      = useState('');

  useEffect(() => {
    simulationService.getScenarios()
      .then(setScenarios)
      .catch(() => setError('No se pudieron cargar los escenarios.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSelect = (scenario) => {
    setSelected(scenario);
    setResults(null);
    setForm({
      agentsAvailable:     numParam(scenario.params, 'agents_available',      DEFAULT_FORM.agentsAvailable),
      volumePerHour:       numParam(scenario.params, 'volume_per_hour',       DEFAULT_FORM.volumePerHour),
      ahtSeconds:          scenario.config?.avg_handle_time ?? DEFAULT_FORM.ahtSeconds,
      slaThresholdSeconds: numParam(scenario.params, 'sla_threshold_seconds', DEFAULT_FORM.slaThresholdSeconds),
      slaTargetPercent:    numParam(scenario.params, 'sla_target_percent',    DEFAULT_FORM.slaTargetPercent),
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: Number(value) }));
  };

  const handleRun = async () => {
    setRunning(true);
    setError('');
    try {
      const data = await simulationService.runSimulation({
        ...form,
        scenarioId: selected?.id,
      });
      setResults(data);
    } catch (e) {
      setError(e?.response?.data?.message ?? 'Error al ejecutar la simulación.');
    } finally {
      setRunning(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  // Group: client-specific first, then global
  const nexoScenarios   = scenarios.filter((s) => s.clientId != null);
  const globalScenarios = scenarios.filter((s) => s.clientId == null);

  const res = results?.result;

  return (
    <Box>
      <PageTitle
        title="Simulador Erlang-C"
        subtitle="Dimensionamiento de dotación y proyección de nivel de servicio"
      />

      {error && (
        <Typography color="error.main" variant="body2" sx={{ mb: 2 }}>{error}</Typography>
      )}

      <Grid container spacing={2.5}>
        {/* ── Panel izquierdo: escenarios + formulario ───────────────────────── */}
        <Grid size={{ xs: 12, md: 4 }}>
          {/* Scenario list */}
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="subtitle2" fontWeight={600} color="text.primary" gutterBottom>
              Escenarios
            </Typography>

            {nexoScenarios.length > 0 && (
              <>
                <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mb: 1 }}>
                  NEXO CARD S.A.
                </Typography>
                {nexoScenarios.map((s) => (
                  <ScenarioItem
                    key={s.id}
                    scenario={s}
                    selected={selected?.id === s.id}
                    onClick={() => handleSelect(s)}
                  />
                ))}
                {globalScenarios.length > 0 && <Divider sx={{ my: 1.5 }} />}
              </>
            )}

            {globalScenarios.length > 0 && (
              <>
                <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mb: 1 }}>
                  ESCENARIOS GLOBALES
                </Typography>
                {globalScenarios.map((s) => (
                  <ScenarioItem
                    key={s.id}
                    scenario={s}
                    selected={selected?.id === s.id}
                    onClick={() => handleSelect(s)}
                  />
                ))}
              </>
            )}
          </Paper>

          {/* Parameter form */}
          {selected && (
            <Paper sx={{ p: 2 }}>
              <Typography variant="subtitle2" fontWeight={600} color="text.primary" gutterBottom>
                Parámetros
              </Typography>
              <Typography variant="caption" color="text.disabled" display="block" sx={{ mb: 1.5 }}>
                Edita los valores y ejecuta la simulación.
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <TextField
                  label="Agentes disponibles"
                  name="agentsAvailable"
                  type="number"
                  size="small"
                  value={form.agentsAvailable}
                  onChange={handleChange}
                  inputProps={{ min: 1, max: 500 }}
                  fullWidth
                />
                <TextField
                  label="Volumen / hora"
                  name="volumePerHour"
                  type="number"
                  size="small"
                  value={form.volumePerHour}
                  onChange={handleChange}
                  inputProps={{ min: 1, max: 5000 }}
                  fullWidth
                  helperText="Contactos por hora"
                />
                <TextField
                  label="TMO (segundos)"
                  name="ahtSeconds"
                  type="number"
                  size="small"
                  value={form.ahtSeconds}
                  onChange={handleChange}
                  inputProps={{ min: 10, max: 3600 }}
                  fullWidth
                  helperText="Tiempo medio de operación"
                />
                <TextField
                  label="Umbral SLA (segundos)"
                  name="slaThresholdSeconds"
                  type="number"
                  size="small"
                  value={form.slaThresholdSeconds}
                  onChange={handleChange}
                  inputProps={{ min: 5, max: 600 }}
                  fullWidth
                  helperText="Responder en menos de N segundos"
                />
                <TextField
                  label="Target SLA (%)"
                  name="slaTargetPercent"
                  type="number"
                  size="small"
                  value={form.slaTargetPercent}
                  onChange={handleChange}
                  inputProps={{ min: 1, max: 100 }}
                  fullWidth
                />
              </Box>

              <Button
                variant="contained"
                fullWidth
                onClick={handleRun}
                disabled={running}
                startIcon={running ? <CircularProgress size={16} color="inherit" /> : <PlayArrowIcon />}
                sx={{ mt: 2 }}
              >
                {running ? 'Calculando…' : 'Ejecutar simulación'}
              </Button>
            </Paper>
          )}
        </Grid>

        {/* ── Panel derecho: resultados ──────────────────────────────────────── */}
        <Grid size={{ xs: 12, md: 8 }}>
          {!selected ? (
            <Paper sx={{
              height: 400, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 2,
              border: '1px dashed', borderColor: 'divider',
            }}>
              <ScienceOutlinedIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
              <Typography variant="body2" color="text.disabled">
                Selecciona un escenario para comenzar
              </Typography>
            </Paper>
          ) : !res ? (
            <Paper sx={{
              height: 400, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 2,
              border: '1px dashed', borderColor: 'divider',
            }}>
              <PlayArrowIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
              <Typography variant="body2" color="text.disabled">
                Configura los parámetros y ejecuta la simulación
              </Typography>
            </Paper>
          ) : !res.isStable ? (
            <Paper sx={{ p: 3, border: '1px solid', borderColor: 'error.main', bgcolor: 'rgba(239,83,80,0.08)' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                <ErrorOutlineIcon sx={{ color: 'error.main', fontSize: 32 }} />
                <Typography variant="h6" color="error.main" fontWeight={700}>Sistema inestable</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">{res.message}</Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                Intensidad de tráfico: <strong>{res.trafficIntensityErlangs} Erlangs</strong> &nbsp;·&nbsp;
                Mínimo de agentes estables: <strong>{res.minStableAgents}</strong>
              </Typography>
            </Paper>
          ) : (
            <Box>
              {/* Status banner */}
              <StatusBanner res={res} scenarioName={selected.name} agentsAvailable={results.input.agentsAvailable} />

              {/* KPI cards */}
              <Grid container spacing={2} sx={{ mt: 0.5 }}>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <ResultCard label="Tráfico" value={res.trafficIntensityErlangs} unit="Erlangs" />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <ResultCard label="P(espera)" value={`${res.erlangCValue}%`} unit="" />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <ResultCard
                    label="SLA alcanzado"
                    value={`${res.slaAchievedPct}%`}
                    unit={`objetivo: ${res.slaTargetPct}%`}
                    highlight={res.slaStatus === 'OK'}
                  />
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <ResultCard label="Agentes mínimos" value={res.requiredAgents} unit="para cumplir SLA" />
                </Grid>
              </Grid>

              {/* Supplementary metrics */}
              <Paper sx={{ p: 2, mt: 2 }}>
                <Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  <MetricInline label="Utilización" value={`${res.utilizationPct}%`} warn={res.utilizationPct > 85} />
                  <MetricInline label="Espera promedio" value={`${res.avgWaitAllSeconds} s`} />
                  <MetricInline label="Excedente de agentes" value={res.agentSurplus >= 0 ? `+${res.agentSurplus}` : String(res.agentSurplus)} warn={res.agentSurplus < 0} />
                  <MetricInline label="Agentes estables mínimos" value={res.minStableAgents} />
                </Box>
              </Paper>

              {/* Sensitivity table */}
              <Paper sx={{ p: 2.5, mt: 2 }}>
                <Typography variant="subtitle2" fontWeight={600} color="text.primary" gutterBottom>
                  Análisis de sensibilidad — dotación vs nivel de servicio
                </Typography>
                <SensitivityTable rows={res.sensitivityTable} target={res.slaTargetPct} />
              </Paper>
            </Box>
          )}
        </Grid>
      </Grid>
    </Box>
  );
};

// ─── Small helpers ────────────────────────────────────────────────────────────
const ScenarioItem = ({ scenario, selected, onClick }) => {
  const color = scenarioColor(scenario.name);
  return (
    <Box
      onClick={onClick}
      sx={{
        display: 'flex', alignItems: 'flex-start', gap: 1.5,
        p: 1.25, borderRadius: 1, cursor: 'pointer', mb: 0.5,
        border: '1px solid',
        borderColor: selected ? color : 'transparent',
        bgcolor: selected ? `${color}18` : 'transparent',
        '&:hover': { bgcolor: `${color}10` },
        transition: 'all 0.15s ease',
      }}
    >
      <Box sx={{ width: 4, height: '100%', minHeight: 32, borderRadius: 1, bgcolor: color, flexShrink: 0 }} />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="body2" fontWeight={selected ? 700 : 400} color="text.primary" noWrap>
          {scenarioLabel(scenario.name)}
        </Typography>
        <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.25 }} noWrap>
          {scenario.description?.slice(0, 60)}{scenario.description?.length > 60 ? '…' : ''}
        </Typography>
      </Box>
    </Box>
  );
};

const StatusBanner = ({ res, scenarioName, agentsAvailable }) => {
  const cfg = STATUS_CFG[res.slaStatus] ?? STATUS_CFG.CRITICAL;
  const { Icon, color, bg, label } = cfg;
  return (
    <Paper sx={{ p: 2, border: '1px solid', borderColor: color, bgcolor: bg, mb: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Icon sx={{ color, fontSize: 28 }} />
          <Box>
            <Typography variant="subtitle1" fontWeight={700} sx={{ color }}>
              {label} — SLA {res.slaAchievedPct}%
            </Typography>
            <Typography variant="caption" color="text.disabled">
              {scenarioLabel(scenarioName)}
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Chip
            label={`${res.slaAchievedPct}% / ${res.slaTargetPct}%`}
            size="small"
            sx={{ bgcolor: `${color}22`, color, border: `1px solid ${color}55` }}
          />
          <Chip
            label={`${agentsAvailable} agentes`}
            size="small"
            variant="outlined"
            sx={{ fontSize: '0.7rem' }}
          />
        </Box>
      </Box>
    </Paper>
  );
};

const MetricInline = ({ label, value, warn = false }) => (
  <Box>
    <Typography variant="caption" color="text.disabled" display="block">{label}</Typography>
    <Typography variant="body1" fontWeight={600} color={warn ? 'warning.main' : 'text.primary'}>
      {value}
    </Typography>
  </Box>
);

export default SimulationPage;
