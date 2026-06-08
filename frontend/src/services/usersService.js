import api from './api';

const getAll = async (params = {}) => {
  const { data } = await api.get('/users', { params });
  return data.data;
};

const getById = async (id) => {
  const { data } = await api.get(`/users/${id}`);
  return data.data;
};

const create = async (payload) => {
  const { data } = await api.post('/users', payload);
  return data.data;
};

const update = async (id, payload) => {
  const { data } = await api.put(`/users/${id}`, payload);
  return data.data;
};

const toggleStatus = async (id) => {
  const { data } = await api.patch(`/users/${id}/status`);
  return data.data;
};

export default { getAll, getById, create, update, toggleStatus };
