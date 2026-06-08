import api from './api';
import { setTokens, setUser, clearTokens } from '../utils/storage';

const login = async (email, password) => {
  const { data } = await api.post('/auth/login', { email, password });
  const { accessToken, refreshToken, user } = data.data;
  setTokens(accessToken, refreshToken);
  setUser(user);
  return user;
};

const logout = async (refreshToken) => {
  try {
    await api.post('/auth/logout', { refreshToken });
  } catch {
    // Always clear local state regardless of server response
  } finally {
    clearTokens();
  }
};

const getMe = async () => {
  const { data } = await api.get('/auth/me');
  return data.data;
};

export default { login, logout, getMe };
