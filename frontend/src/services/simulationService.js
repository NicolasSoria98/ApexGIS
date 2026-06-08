import api from './api';

const getScenarios = async () => {
  const { data } = await api.get('/simulation/scenarios');
  return data.data;
};

const runSimulation = async (params) => {
  const { data } = await api.post('/simulation/run', params);
  return data.data;
};

const updateStatus = async (id, status) => {
  const { data } = await api.patch(`/simulation/scenarios/${id}/status`, { status });
  return data.data;
};

export default { getScenarios, runSimulation, updateStatus };
