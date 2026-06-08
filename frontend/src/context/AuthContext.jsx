import { createContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';
import { getAccessToken, getUser, getRefreshToken } from '../utils/storage';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true); // true while restoring session from storage

  // Restore session on mount — no API call needed; the Axios interceptor
  // will handle refresh automatically if the stored access token is expired.
  useEffect(() => {
    const token  = getAccessToken();
    const stored = getUser();
    if (token && stored) {
      setUser(stored);
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (email, password) => {
    const userData = await authService.login(email, password);
    setUser(userData);
    return userData;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    await authService.logout(refreshToken);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
