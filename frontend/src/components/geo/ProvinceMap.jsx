import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import geographyService from '../../services/geographyService';

// Forces Leaflet to recalculate container size after React lays out the DOM.
// Without this, maps inside dynamic layouts (dashboards, Grid) render as 0px.
const MapResizer = () => {
  const map = useMap();
  useEffect(() => {
    const id = setTimeout(() => map.invalidateSize(), 0);
    return () => clearTimeout(id);
  }, [map]);
  return null;
};

const TILE_URL  = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

const REGION_COLORS = {
  'Buenos Aires': '#2196F3',
  'CABA':         '#EF5350',
  'Pampeana':     '#66BB6A',
  'NOA':          '#FFA726',
  'NEA':          '#AB47BC',
  'Cuyo':         '#26C6DA',
  'Patagonia':    '#78909C',
};

const getStyle = (feature) => {
  const color = REGION_COLORS[feature?.properties?.regionName] ?? '#1565C0';
  return { weight: 1, color, fillColor: color, fillOpacity: 0.25 };
};

const getHoverStyle = (feature) => {
  const color = REGION_COLORS[feature?.properties?.regionName] ?? '#1565C0';
  return { weight: 2, color, fillColor: color, fillOpacity: 0.55 };
};

const MAP_CSS = `
  .leaflet-container { background: #0B1929 !important; }
  .apex-tip {
    background: rgba(13,33,55,0.96) !important;
    border: 1px solid #1E88E5 !important;
    color: #E3F2FD !important;
    font-size: 12px;
    padding: 4px 10px !important;
    border-radius: 4px !important;
    box-shadow: 0 2px 8px rgba(0,0,0,0.6) !important;
  }
  .apex-tip::before { border-top-color: #1E88E5 !important; }
  .leaflet-control-zoom a {
    background: #0D2137 !important;
    color: #90CAF9 !important;
    border-color: #1E3A5F !important;
  }
  .leaflet-control-zoom a:hover { background: #1E3A5F !important; }
  .leaflet-control-attribution {
    background: rgba(13,33,55,0.75) !important;
    color: #546E7A !important;
    font-size: 10px !important;
  }
  .leaflet-control-attribution a { color: #78909C !important; }
`;

const onEachFeature = (feature, layer) => {
  layer.bindTooltip(feature.properties.name, {
    sticky:    true,
    className: 'apex-tip',
    direction: 'top',
    offset:    [0, -4],
  });
  layer.on('mouseover', () => layer.setStyle(getHoverStyle(feature)));
  layer.on('mouseout',  () => layer.setStyle(getStyle(feature)));
};

const ProvinceMap = ({ height = 400, zoom = 4, scrollWheel = true }) => {
  const [geojson, setGeojson] = useState(null);
  const [error,   setError]   = useState(false);

  useEffect(() => {
    geographyService.getProvinces(true)
      .then(setGeojson)
      .catch(() => setError(true));
  }, []);

  return (
    <Box sx={{ height, width: '100%', position: 'relative', borderRadius: 1, overflow: 'hidden' }}>
      <style>{MAP_CSS}</style>

      <MapContainer
        center={[-38, -63]}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={scrollWheel}
        zoomControl={scrollWheel}
      >
        <MapResizer />
        <TileLayer url={TILE_URL} attribution={TILE_ATTR} />
        {geojson && (
          <GeoJSON
            key="provinces"
            data={geojson}
            style={getStyle}
            onEachFeature={onEachFeature}
          />
        )}
      </MapContainer>

      {!geojson && !error && (
        <Box sx={{
          position: 'absolute', inset: 0, zIndex: 800,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          gap: 1.5,
          bgcolor: 'rgba(11,25,41,0.80)',
        }}>
          <CircularProgress size={18} thickness={4} />
          <Typography variant="body2" color="text.secondary">Cargando mapa…</Typography>
        </Box>
      )}

      {error && (
        <Box sx={{
          position: 'absolute', inset: 0, zIndex: 800,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          bgcolor: 'rgba(11,25,41,0.65)',
        }}>
          <Typography variant="body2" color="error.main">No se pudo cargar el mapa</Typography>
        </Box>
      )}
    </Box>
  );
};

export default ProvinceMap;
