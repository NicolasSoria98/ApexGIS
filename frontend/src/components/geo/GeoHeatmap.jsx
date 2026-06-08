import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, GeoJSON, CircleMarker, useMap } from 'react-leaflet';
import Box              from '@mui/material/Box';
import Chip             from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Divider          from '@mui/material/Divider';
import MenuItem         from '@mui/material/MenuItem';
import Select           from '@mui/material/Select';
import Typography       from '@mui/material/Typography';
import LightbulbOutlinedIcon   from '@mui/icons-material/LightbulbOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import LayersOutlinedIcon      from '@mui/icons-material/LayersOutlined';
import geographyService from '../../services/geographyService';

// ─── Constants ────────────────────────────────────────────────────────────────
const TILE_URL    = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
const TILE_ATTR   = '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';
const NONE_KEY    = 'none';
const BUBBLE_MIN  = 4;
const BUBBLE_MAX  = 22;

// ─── KPI config ───────────────────────────────────────────────────────────────
export const KPI_CFG = {
  volume:      { label: 'Volumen',  unit: 'contactos', higherBetter: true,  stops: ['#1A3A5C','#1565C0','#42A5F5'], legend: ['Bajo','Alto'],   fmt: (v) => v != null ? v.toLocaleString('es-AR') : '—' },
  sla:         { label: 'SLA',      unit: '%',          higherBetter: true,  stops: ['#C62828','#F9A825','#2E7D32'], legend: ['<70%','>95%'],   fmt: (v) => v != null ? `${v}%` : '—' },
  csat:        { label: 'CSAT',     unit: '/5',         higherBetter: true,  stops: ['#C62828','#F9A825','#2E7D32'], legend: ['<3.0','>4.5'],   fmt: (v) => v != null ? `${v}` : '—' },
  aht:         { label: 'TMO',      unit: 'seg',        higherBetter: false, stops: ['#2E7D32','#F9A825','#C62828'], legend: ['<200s','>320s'], fmt: (v) => v != null ? `${v}s` : '—' },
  abandonRate: { label: 'Abandono', unit: '%',          higherBetter: false, stops: ['#2E7D32','#F9A825','#C62828'], legend: ['<8%','>25%'],   fmt: (v) => v != null ? `${v}%` : '—' },
  fcr:         { label: 'FCR',      unit: '%',          higherBetter: true,  stops: ['#C62828','#F9A825','#2E7D32'], legend: ['<60%','>85%'],  fmt: (v) => v != null ? `${v}%` : '—' },
};

// ─── Color helpers ────────────────────────────────────────────────────────────
const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgbToHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const lerp = (stops, t) => {
  const c = Math.max(0, Math.min(1, t));
  const n = stops.length - 1;
  const i = Math.min(Math.floor(c * n), n - 1);
  const a = hexToRgb(stops[i]);
  const b = hexToRgb(stops[i + 1]);
  const f = c * n - i;
  return rgbToHex(a.map((v, k) => v + (b[k] - v) * f));
};
const getColor = (kpi, value, min, max) => {
  if (value == null) return '#1A2E3B';
  return lerp(KPI_CFG[kpi].stops, (value - min) / (max - min || 1));
};
const norm = (value, min, max) => Math.max(0, Math.min(1, (value - min) / (max - min || 1)));

// ─── Range helper ─────────────────────────────────────────────────────────────
const computeRange = (features, kpi) => {
  if (!features || kpi === NONE_KEY) return [0, 1];
  const vals = features.map((f) => f.properties[kpi]).filter((v) => v != null && v > 0);
  return vals.length ? [Math.min(...vals), Math.max(...vals)] : [0, 1];
};

// ─── Centroid from GeoJSON bounding box ───────────────────────────────────────
const flattenCoords = (geometry) => {
  if (geometry.type === 'Polygon')      return geometry.coordinates.flat(1);
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat(2);
  return [];
};
const featureCentroid = (feature) => {
  const coords = flattenCoords(feature.geometry);
  if (!coords.length) return null;
  const lats = coords.map((c) => c[1]);
  const lngs = coords.map((c) => c[0]);
  return [
    (Math.min(...lats) + Math.max(...lats)) / 2,
    (Math.min(...lngs) + Math.max(...lngs)) / 2,
  ];
};

// ─── MapResizer — must live inside MapContainer ───────────────────────────────
const MapResizer = () => {
  const map = useMap();
  useEffect(() => {
    const id = setTimeout(() => map.invalidateSize(), 0);
    return () => clearTimeout(id);
  }, [map]);
  return null;
};

// ─── Bubble size legend ───────────────────────────────────────────────────────
const BubbleScale = ({ color }) => (
  <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 2 }}>
    {[5, 9, 14, 20].map((r, i) => (
      <Box key={i} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
        <Box sx={{
          width: r * 2, height: r * 2, borderRadius: '50%',
          bgcolor: color, opacity: 0.75,
          border: '1px solid rgba(255,255,255,0.2)',
          flexShrink: 0,
        }} />
        {i === 0 && <Typography variant="caption" color="text.disabled" sx={{ fontSize: 10 }}>Bajo</Typography>}
        {i === 3 && <Typography variant="caption" color="text.disabled" sx={{ fontSize: 10 }}>Alto</Typography>}
      </Box>
    ))}
  </Box>
);

// ─── Leaflet CSS ──────────────────────────────────────────────────────────────
const MAP_CSS = [
  '.leaflet-container { background: #0B1929 !important; }',
  '.geo-tip { background: rgba(11,25,41,0.97) !important; border: 1px solid #1E3A5F !important;',
  '  color: #B0BEC5 !important; font-size: 12px !important; padding: 0 !important;',
  '  border-radius: 6px !important; box-shadow: 0 4px 16px rgba(0,0,0,0.7) !important;',
  '  min-width: 190px; pointer-events: none !important; }',
  '.geo-tip::before { border-top-color: #1E3A5F !important; }',
  '.geo-tip .th { font-weight: 700; font-size: 13px; color: #E3F2FD;',
  '  padding: 8px 12px 6px; border-bottom: 1px solid #1E3A5F; }',
  '.geo-tip .tr { display:flex; justify-content:space-between; gap:12px; padding:3px 12px; }',
  '.geo-tip .tr b { color: #E3F2FD; font-weight: 600; }',
  '.geo-tip .tr.hl b { color: #42A5F5; }',
  '.geo-tip .sep { border-top: 1px solid #1E3A5F; margin: 4px 0; }',
  '.geo-tip .ft { padding: 4px 12px 8px; }',
  '.leaflet-control-attribution { background: rgba(11,25,41,0.75) !important;',
  '  color: #546E7A !important; font-size: 10px !important; }',
  '.leaflet-control-attribution a { color: #78909C !important; }',
].join('\n');

// ─── GeoHeatmap ───────────────────────────────────────────────────────────────
const GeoHeatmap = ({ days = 30, clientId, mapHeight = 380 }) => {
  const mapRef = useRef(null);

  const [data,         setData]         = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');
  const [primaryKpi,   setPrimaryKpi]   = useState('volume');
  const [secondaryKpi, setSecondaryKpi] = useState(NONE_KEY);

  useEffect(() => {
    setLoading(true);
    setError('');
    geographyService.getHeatmap({ clientId, days })
      .then(setData)
      .catch(() => setError('No se pudo cargar el mapa territorial.'))
      .finally(() => setLoading(false));
  }, [clientId, days]);

  const handlePrimaryChange = (kpi) => {
    setPrimaryKpi(kpi);
    if (secondaryKpi === kpi) setSecondaryKpi(NONE_KEY);
  };

  const isDual = secondaryKpi !== NONE_KEY;

  const [rMin1, rMax1] = useMemo(() => computeRange(data?.geojson?.features, primaryKpi),   [data, primaryKpi]);
  const [rMin2, rMax2] = useMemo(() => computeRange(data?.geojson?.features, secondaryKpi), [data, secondaryKpi]);

  // Centroids computed once from GeoJSON geometry bounding boxes
  const centroids = useMemo(() => {
    if (!data?.geojson?.features) return {};
    const result = {};
    for (const f of data.geojson.features) {
      const c = featureCentroid(f);
      if (c) result[f.properties.id] = c;
    }
    return result;
  }, [data]);

  // getStyle only depends on primary KPI — secondary is shown via bubbles
  const getStyle = useCallback((feature) => {
    const p    = feature.properties;
    const val1 = p[primaryKpi];
    const fill = getColor(primaryKpi, val1 || null, rMin1, rMax1);
    return { fillColor: fill, fillOpacity: val1 ? 0.75 : 0.2, color: '#0B1929', weight: 0.8 };
  }, [primaryKpi, rMin1, rMax1]);

  const onEachFeature = useCallback((feature, layer) => {
    const p    = feature.properties;
    const cfg1 = KPI_CFG[primaryKpi];
    const cfg2 = isDual ? KPI_CFG[secondaryKpi] : null;
    const row  = (lbl, val, hl) => val != null
      ? `<div class="tr${hl ? ' hl' : ''}"><span>${lbl}</span><b>${val}</b></div>`
      : '';
    const tip = [
      `<div class="th">${p.name || '—'}</div>`,
      `<div class="tr${primaryKpi === 'volume' ? ' hl' : ''}">`,
      `  <span>Volumen</span><b>${p.volume ? p.volume.toLocaleString('es-AR') + ' cont.' : '0 contactos'}</b>`,
      `</div>`,
      row('SLA',      p.sla         != null ? p.sla + '%'         : null, primaryKpi === 'sla'),
      row('CSAT',     p.csat        != null ? p.csat + '/5'       : null, primaryKpi === 'csat'),
      row('TMO',      p.aht         != null ? p.aht + ' seg'      : null, primaryKpi === 'aht'),
      row('Abandono', p.abandonRate != null ? p.abandonRate + '%' : null, primaryKpi === 'abandonRate'),
      row('FCR',      p.fcr         != null ? p.fcr + '%'         : null, primaryKpi === 'fcr'),
      '<div class="sep"></div>',
      '<div class="ft">',
      `<div class="tr"><span>Participación</span><b>${p.nationalShare || 0}%</b></div>`,
      (p.volume && cfg1 ? `<div class="tr"><span>Ranking ${cfg1.label}</span><b>#${(p.rankings && p.rankings[primaryKpi]) || '—'} / 24</b></div>` : ''),
      (cfg2 && p.volume ? `<div class="tr"><span>Ranking ${cfg2.label}</span><b>#${(p.rankings && p.rankings[secondaryKpi]) || '—'} / 24</b></div>` : ''),
      '</div>',
    ].join('');
    layer.bindTooltip(tip, { sticky: true, className: 'geo-tip', direction: 'top', offset: [0, -4] });
    layer.on('mouseover', () => {
      const hc = getColor(primaryKpi, p[primaryKpi] || null, rMin1, rMax1);
      layer.setStyle({ fillOpacity: 0.95, color: hc, weight: 2 });
    });
    layer.on('mouseout', () => layer.setStyle(getStyle(feature)));
  }, [primaryKpi, secondaryKpi, isDual, rMin1, rMax1, getStyle]);

  const cfg1        = KPI_CFG[primaryKpi];
  const cfg2        = isDual ? KPI_CFG[secondaryKpi] : null;
  const topBottom   = data?.topBottom?.[primaryKpi];
  const national    = data?.national;
  const bubbleColor = cfg2 ? lerp(cfg2.stops, 0.7) : '#42A5F5';

  return (
    <Box>
      <style>{MAP_CSS}</style>

      {/* Header */}
      <Box sx={{ px: 2.5, pt: 2.5, pb: 1.5, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
        <Typography variant="subtitle2" fontWeight={600} color="text.primary" sx={{ flex: 'none' }}>
          Distribución Territorial
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', ml: 'auto' }}>

          {/* Primary KPI selector */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '2px', background: 'linear-gradient(to right, ' + cfg1.stops.join(',') + ')' }} />
            <Typography variant="caption" color="text.disabled">Color</Typography>
            <Select value={primaryKpi} onChange={(e) => handlePrimaryChange(e.target.value)} size="small"
              disabled={loading || !!error}
              sx={{ fontSize: 13, minWidth: 120, height: 30, '.MuiOutlinedInput-notchedOutline': { borderColor: 'divider' } }}>
              {Object.entries(KPI_CFG).map(([k, c]) => (
                <MenuItem key={k} value={k} sx={{ fontSize: 13 }}>{c.label}</MenuItem>
              ))}
            </Select>
          </Box>

          <Typography variant="caption" color="text.disabled" sx={{ fontWeight: 700 }}>vs</Typography>

          {/* Secondary KPI selector — bubble */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#42A5F5', opacity: 0.75, border: '1px solid', borderColor: 'divider' }} />
            <Typography variant="caption" color="text.disabled">Burbuja</Typography>
            <Select value={secondaryKpi} onChange={(e) => setSecondaryKpi(e.target.value)} size="small"
              disabled={loading || !!error}
              sx={{ fontSize: 13, minWidth: 120, height: 30, '.MuiOutlinedInput-notchedOutline': { borderColor: isDual ? 'primary.main' : 'divider' } }}>
              <MenuItem value={NONE_KEY} sx={{ fontSize: 13, color: 'text.disabled' }}>Ninguno</MenuItem>
              {Object.entries(KPI_CFG).filter(([k]) => k !== primaryKpi).map(([k, c]) => (
                <MenuItem key={k} value={k} sx={{ fontSize: 13 }}>{c.label}</MenuItem>
              ))}
            </Select>
          </Box>

          {isDual && (
            <Chip icon={<LayersOutlinedIcon sx={{ fontSize: 13 }} />} label="Modo dual activo"
              size="small" color="primary" variant="outlined" sx={{ fontSize: 11, height: 22 }} />
          )}
        </Box>
      </Box>

      <Divider />

      {/* Body — plain flexbox, NOT Grid, to give MapContainer an explicit pixel width */}
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' } }}>

        {/* Map — 66% width md+, 100% xs */}
        <Box sx={{ position: 'relative', width: { xs: '100%', md: '66.67%' }, height: mapHeight, overflow: 'hidden', flexShrink: 0 }}>
          <MapContainer ref={mapRef} center={[-38, -63]} zoom={3}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={false} zoomControl={false}>
            <MapResizer />
            <TileLayer url={TILE_URL} attribution={TILE_ATTR} />

            {/* Choropleth layer */}
            {data && data.geojson && (
              <GeoJSON key={primaryKpi + '-' + secondaryKpi} data={data.geojson}
                style={getStyle} onEachFeature={onEachFeature} />
            )}

            {/* Bubble layer — rendered on top, non-interactive so choropleth tooltips still fire */}
            {isDual && data && data.geojson && data.geojson.features.map((f) => {
              const val2   = f.properties[secondaryKpi];
              if (val2 == null || f.properties.volume === 0) return null;
              const center = centroids[f.properties.id];
              if (!center) return null;
              const radius = BUBBLE_MIN + norm(val2, rMin2, rMax2) * (BUBBLE_MAX - BUBBLE_MIN);
              return (
                <CircleMarker
                  key={'b-' + f.properties.id}
                  center={center}
                  radius={radius}
                  interactive={false}
                  pathOptions={{
                    fillColor: bubbleColor,
                    fillOpacity: 0.75,
                    color: '#0B1929',
                    weight: 1,
                  }}
                />
              );
            })}
          </MapContainer>

          {/* Zoom controls */}
          <Box sx={{
            position: 'absolute', bottom: 32, right: 8, zIndex: 800,
            display: 'flex', flexDirection: 'column', gap: '2px',
          }}>
            {['+', '−'].map((symbol, i) => (
              <Box
                key={symbol}
                component="button"
                onClick={() => i === 0 ? mapRef.current?.zoomIn() : mapRef.current?.zoomOut()}
                sx={{
                  width: 28, height: 28,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  bgcolor: 'rgba(11,25,41,0.92)',
                  border: '1px solid #1E3A5F',
                  borderRadius: '4px',
                  color: '#B0BEC5',
                  fontSize: 18,
                  lineHeight: 1,
                  cursor: 'pointer',
                  userSelect: 'none',
                  transition: 'background 0.15s, color 0.15s',
                  '&:hover': { bgcolor: '#1E3A5F', color: '#E3F2FD' },
                  '&:active': { bgcolor: '#1565C0', color: '#fff' },
                }}
              >
                {symbol}
              </Box>
            ))}
          </Box>

          {/* Dual mode overlay label */}
          {isDual && !loading && data && cfg2 && (
            <Box sx={{ position: 'absolute', bottom: 8, left: 8, zIndex: 800,
              bgcolor: 'rgba(11,25,41,0.88)', border: '1px solid', borderColor: 'primary.dark',
              borderRadius: 1, px: 1.2, py: 0.5 }}>
              <Typography variant="caption" color="primary.light" sx={{ fontSize: 10 }}>
                {'Color → ' + cfg1.label + ' · Burbuja → ' + cfg2.label}
              </Typography>
            </Box>
          )}

          {loading && (
            <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 800,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5,
              bgcolor: 'rgba(11,25,41,0.85)' }}>
              <CircularProgress size={18} thickness={4} />
              <Typography variant="body2" color="text.secondary">Cargando mapa…</Typography>
            </Box>
          )}

          {!loading && error && (
            <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 800,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              bgcolor: 'rgba(11,25,41,0.85)' }}>
              <Typography variant="body2" color="error.main">{error}</Typography>
            </Box>
          )}
        </Box>

        {/* Side panel — 33% width md+, 100% xs */}
        <Box sx={{ width: { xs: '100%', md: '33.33%' }, height: { md: mapHeight },
          p: 2, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2,
          borderLeft: { md: '1px solid' }, borderTop: { xs: '1px solid', md: 'none' },
          borderColor: 'divider' }}>

          {/* Primary KPI color legend */}
          <Box>
            <Typography variant="caption" fontWeight={700} color="text.secondary"
              sx={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>{cfg1.label}</Typography>
            <Box sx={{ mt: 0.75 }}>
              <Box sx={{ height: 10, borderRadius: 1, background: 'linear-gradient(to right, ' + cfg1.stops.join(', ') + ')' }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.25 }}>
                <Typography variant="caption" color="text.disabled">{cfg1.legend[0]}</Typography>
                <Typography variant="caption" color="text.disabled">{cfg1.legend[cfg1.legend.length - 1]}</Typography>
              </Box>
            </Box>
          </Box>

          {/* Secondary KPI bubble legend */}
          {isDual && cfg2 && (
            <Box>
              <Typography variant="caption" fontWeight={700} color="text.secondary"
                sx={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>
                {cfg2.label + ' — tamaño burbuja'}
              </Typography>
              <Box sx={{ mt: 0.75 }}>
                <BubbleScale color={bubbleColor} />
                <Typography variant="caption" color="text.disabled"
                  sx={{ display: 'block', mt: 0.5, fontSize: 10, lineHeight: 1.3 }}>
                  {'Burbuja mayor = mayor ' + cfg2.label.toLowerCase() + (cfg2.higherBetter ? ' (mejor)' : ' (peor)')}
                </Typography>
              </Box>
            </Box>
          )}

          {/* No-data chip (single mode only) */}
          {!isDual && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Box sx={{ width: 10, height: 10, borderRadius: '2px', bgcolor: '#1A2E3B', border: '1px solid', borderColor: 'divider' }} />
              <Typography variant="caption" color="text.disabled">Sin datos</Typography>
            </Box>
          )}

          <Divider />

          {/* Top 5 */}
          {topBottom && topBottom.top && topBottom.top.length > 0 && (
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.75 }}>
                <EmojiEventsOutlinedIcon sx={{ fontSize: 14, color: 'warning.main' }} />
                <Typography variant="caption" fontWeight={700} color="text.secondary"
                  sx={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>
                  {'Top 5 — ' + cfg1.label}
                </Typography>
              </Box>
              {topBottom.top.map((item, i) => (
                <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 0.4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Typography variant="caption" color="text.disabled" sx={{ minWidth: 16 }}>{'#' + (i + 1)}</Typography>
                    <Typography variant="caption" color="text.primary" noWrap sx={{ maxWidth: 120 }}>{item.province}</Typography>
                  </Box>
                  <Typography variant="caption" fontWeight={600} color="primary.light">{cfg1.fmt(item.value)}</Typography>
                </Box>
              ))}
            </Box>
          )}

          {/* Bottom 5 */}
          {topBottom && topBottom.bottom && topBottom.bottom.length > 0 && (
            <Box>
              <Typography variant="caption" fontWeight={700} color="text.secondary"
                sx={{ textTransform: 'uppercase', letterSpacing: 0.8, display: 'block', mb: 0.75 }}>
                {'Bottom 5 — ' + cfg1.label}
              </Typography>
              {topBottom.bottom.map((item, i) => (
                <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 0.4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <Typography variant="caption" color="text.disabled" sx={{ minWidth: 16 }}>{topBottom.bottom.length - i}</Typography>
                    <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 120 }}>{item.province}</Typography>
                  </Box>
                  <Typography variant="caption" fontWeight={600} color="text.disabled">{cfg1.fmt(item.value)}</Typography>
                </Box>
              ))}
            </Box>
          )}

          {/* National summary chips */}
          {national && (
            <Box>
              <Divider sx={{ mb: 1.5 }} />
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                <Chip size="small" label={national.totalVolume.toLocaleString('es-AR') + ' contactos'} sx={{ fontSize: 11 }} />
                <Chip size="small" label={national.activeProvinces + ' / ' + national.totalProvinces + ' prov.'} sx={{ fontSize: 11 }} />
              </Box>
            </Box>
          )}

        </Box>
      </Box>

      {/* Insights */}
      {data && data.insights && data.insights.length > 0 && (
        <Box>
          <Divider />
          <Box sx={{ px: 2.5, py: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
              <LightbulbOutlinedIcon sx={{ fontSize: 15, color: 'warning.main' }} />
              <Typography variant="caption" fontWeight={700} color="text.secondary"
                sx={{ textTransform: 'uppercase', letterSpacing: 0.8 }}>
                Insights Territoriales
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              {data.insights.map((text, i) => (
                <Typography key={i} variant="caption" color="text.secondary">{'• ' + text}</Typography>
              ))}
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default GeoHeatmap;
