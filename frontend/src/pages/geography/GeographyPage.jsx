import { useState, useEffect } from 'react';
import Grid from '@mui/material/Grid';
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableHead from '@mui/material/TableHead';
import TableBody from '@mui/material/TableBody';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import PageTitle from '../../components/common/PageTitle';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ProvinceMap from '../../components/geo/ProvinceMap';
import geographyService from '../../services/geographyService';

const REGION_COLORS = {
  'Buenos Aires': '#2196F3',
  'CABA':         '#EF5350',
  'Pampeana':     '#66BB6A',
  'NOA':          '#FFA726',
  'NEA':          '#AB47BC',
  'Cuyo':         '#26C6DA',
  'Patagonia':    '#78909C',
};

const ColorDot = ({ regionName }) => (
  <Box
    component="span"
    sx={{
      display:      'inline-block',
      width:        10,
      height:       10,
      borderRadius: '50%',
      bgcolor:      REGION_COLORS[regionName] ?? 'primary.main',
      mr:           1,
      flexShrink:   0,
    }}
  />
);

const GeographyPage = () => {
  const [regions,   setRegions]   = useState([]);
  const [provinces, setProvinces] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  useEffect(() => {
    Promise.all([
      geographyService.getRegions(),
      geographyService.getProvinces(false),
    ])
      .then(([r, p]) => { setRegions(r); setProvinces(p); })
      .catch(() => setError('No se pudo cargar la información geográfica.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  const total = provinces.length;

  return (
    <Box>
      <PageTitle
        title="Geografía"
        subtitle={`${total} jurisdicciones · 7 regiones · Argentina`}
      />

      {error && (
        <Typography color="error.main" variant="body2" sx={{ mb: 2 }}>{error}</Typography>
      )}

      <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
        {/* ── Mapa ──────────────────────────────────────────────────────────── */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 0, overflow: 'hidden' }}>
            <ProvinceMap height={560} zoom={4} />
          </Paper>
        </Grid>

        {/* ── Panel de regiones ─────────────────────────────────────────────── */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ p: 2.5, height: 560, overflow: 'auto' }}>
            <Typography variant="subtitle2" fontWeight={600} color="text.primary" gutterBottom>
              Provincias por región
            </Typography>

            {regions.length === 0 ? (
              <Typography variant="body2" color="text.disabled" sx={{ mt: 2 }}>
                Sin datos de regiones. Ejecute el seed 011.
              </Typography>
            ) : (
              regions.map((region) => (
                <Box key={region.id} sx={{ mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.75 }}>
                    <ColorDot regionName={region.name} />
                    <Typography variant="body2" fontWeight={700} color="text.primary" sx={{ flexGrow: 1 }}>
                      {region.name}
                    </Typography>
                    <Chip
                      label={(region.provinces ?? []).length}
                      size="small"
                      sx={{ fontSize: '0.65rem', height: 18, ml: 1 }}
                    />
                  </Box>
                  {(region.provinces ?? []).map((p) => (
                    <Typography
                      key={p.id}
                      variant="body2"
                      color="text.secondary"
                      sx={{ pl: 2.5, py: 0.2, fontSize: '0.78rem' }}
                    >
                      {p.name}
                    </Typography>
                  ))}
                </Box>
              ))
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* ── Tabla de provincias ───────────────────────────────────────────────── */}
      {provinces.length > 0 && (
        <Paper sx={{ p: 2.5 }}>
          <Typography variant="subtitle2" fontWeight={600} color="text.primary" gutterBottom>
            Detalle de jurisdicciones
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Provincia</TableCell>
                <TableCell>Código INDEC</TableCell>
                <TableCell>Región</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {provinces.map((p) => (
                <TableRow key={p.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <ColorDot regionName={p.regionName} />
                      <Typography variant="body2" color="text.primary">{p.name}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary" fontFamily="monospace">
                      {p.code ?? '—'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {p.regionName ? (
                      <Chip
                        label={p.regionName}
                        size="small"
                        sx={{
                          fontSize:  '0.7rem',
                          bgcolor:   `${REGION_COLORS[p.regionName] ?? '#1565C0'}22`,
                          color:     REGION_COLORS[p.regionName] ?? 'primary.main',
                          border:    '1px solid',
                          borderColor: `${REGION_COLORS[p.regionName] ?? '#1565C0'}66`,
                        }}
                      />
                    ) : (
                      <Typography variant="caption" color="text.disabled">—</Typography>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}
    </Box>
  );
};

export default GeographyPage;
