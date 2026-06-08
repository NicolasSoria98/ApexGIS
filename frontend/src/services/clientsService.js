import api from './api';

const getAll = async (params = {}) => {
  const { data } = await api.get('/clients', { params });
  return data.data;
};

const getById = async (id) => {
  const { data } = await api.get(`/clients/${id}`);
  return data.data;
};

const create = async (payload) => {
  const { data } = await api.post('/clients', payload);
  return data.data;
};

const update = async (id, payload) => {
  const { data } = await api.put(`/clients/${id}`, payload);
  return data.data;
};

const toggleStatus = async (id) => {
  const { data } = await api.patch(`/clients/${id}/status`);
  return data.data;
};

export default { getAll, getById, create, update, toggleStatus };
