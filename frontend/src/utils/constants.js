export const ROLES = Object.freeze({
  ADMIN:          'ADMIN',
  CLIENT_SUCCESS: 'CLIENT_SUCCESS',
  CLIENT:         'CLIENT',
});

export const ROUTES = Object.freeze({
  LOGIN:                 '/login',
  DASHBOARD_EXECUTIVE:   '/dashboard/executive',
  DASHBOARD_OPERATIONAL: '/dashboard/operational',
  NOT_FOUND:             '*',
});

export const API_ENDPOINTS = Object.freeze({
  AUTH_LOGIN:   '/auth/login',
  AUTH_REFRESH: '/auth/refresh',
  AUTH_LOGOUT:  '/auth/logout',
  AUTH_ME:      '/auth/me',
});
