// ── Storage keys ─────────────────────────────────────────────────────────
// Prefixed with 'apex_' to avoid collisions with other apps on the same origin.
//
// MIGRATION TODO (production):
//   Move refresh token to HttpOnly cookie set by the backend.
//   Only remove REFRESH_TOKEN from localStorage — the rest stays unchanged.
const KEYS = Object.freeze({
  ACCESS_TOKEN:  'apex_access_token',
  REFRESH_TOKEN: 'apex_refresh_token',
  USER:          'apex_user',
});

export const getAccessToken  = () => localStorage.getItem(KEYS.ACCESS_TOKEN);
export const getRefreshToken = () => localStorage.getItem(KEYS.REFRESH_TOKEN);

export const getUser = () => {
  try {
    const raw = localStorage.getItem(KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setTokens = (accessToken, refreshToken) => {
  localStorage.setItem(KEYS.ACCESS_TOKEN,  accessToken);
  localStorage.setItem(KEYS.REFRESH_TOKEN, refreshToken);
};

export const setUser = (user) =>
  localStorage.setItem(KEYS.USER, JSON.stringify(user));

export const clearTokens = () => {
  Object.values(KEYS).forEach((key) => localStorage.removeItem(key));
};
