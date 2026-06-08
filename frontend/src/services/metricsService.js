import api from './api';

const getSummary = async (params = {}) => {
  const { data } = await api.get('/metrics/summary', { params });
  return data.data;
};

const getAll = async (params = {}) => {
  const { data } = await api.get('/metrics', { params });
  return data.data;
};

export default { getSummary, getAll };
