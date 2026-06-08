import api from './api';

const getRegions = async () => {
  const { data } = await api.get('/geography/regions');
  return data.data;
};

const getProvinces = async (geo = false) => {
  const { data } = await api.get('/geography/provinces', {
    params: geo ? { geo: 'true' } : {},
  });
  return data.data;
};

const getProvinceById = async (id, geo = false) => {
  const { data } = await api.get(`/geography/provinces/${id}`, {
    params: geo ? { geo: 'true' } : {},
  });
  return data.data;
};

// Returns a merged GeoJSON + analytics payload for the choropleth heatmap.
// Single request: provinces geometry + per-province KPIs + insights + top/bottom.
const getHeatmap = async ({ clientId, days = 30 } = {}) => {
  const params = { days };
  if (clientId) params.clientId = clientId;
  const { data } = await api.get('/geography/heatmap', { params });
  return data.data;
};

export default { getRegions, getProvinces, getProvinceById, getHeatmap };
