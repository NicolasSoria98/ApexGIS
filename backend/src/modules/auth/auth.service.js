const bcrypt = require('bcrypt');
const jwt    = require('jsonwebtoken');
const crypto = require('crypto');
const env      = require('../../config/env');
const AppError = require('../../shared/errors/AppError');
const repo     = require('./auth.repository');

// ── Helpers ───────────────────────────────────────────────────────────────

const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

// Parses expiry strings like "7d", "15m", "24h" into milliseconds
const parseExpiry = (expiry) => {
  const match = expiry.match(/^(\d+)([smhd])$/);
  if (!match) throw new Error(`Invalid expiry format: ${expiry}`);
  const value = parseInt(match[1], 10);
  const ms    = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return value * ms[match[2]];
};

const generateAccessToken = (user) =>
  jwt.sign(
    {
      sub:      user.id,
      email:    user.email,
      role:     user.role_name,
      clientId: user.client_id,
    },
    env.jwt.accessSecret,
    { expiresIn: env.jwt.accessExpiresIn }
  );

const generateRefreshToken = () => crypto.randomBytes(64).toString('hex');

const buildExpiresAt = () =>
  new Date(Date.now() + parseExpiry(env.jwt.refreshExpiresIn));

// ── Public service methods ────────────────────────────────────────────────

const login = async (email, password) => {
  const user = await repo.findUserByEmail(email);

  // Deliberate: same error for "not found" and "wrong password" to prevent user enumeration
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.is_active) {
    throw new AppError('Account is disabled', 403, 'ACCOUNT_DISABLED');
  }

  await repo.updateLastLogin(user.id);

  const accessToken  = generateAccessToken(user);
  const refreshToken = generateRefreshToken();

  await repo.saveRefreshToken(user.id, hashToken(refreshToken), buildExpiresAt());

  return {
    accessToken,
    refreshToken,
    user: {
      id:        user.id,
      email:     user.email,
      firstName: user.first_name,
      lastName:  user.last_name,
      role:      user.role_name,
      clientId:  user.client_id,
    },
  };
};

const refresh = async (incomingToken) => {
  if (!incomingToken) {
    throw new AppError('Refresh token required', 401, 'TOKEN_REQUIRED');
  }

  const stored = await repo.findRefreshToken(hashToken(incomingToken));

  if (!stored) {
    throw new AppError('Invalid refresh token', 401, 'INVALID_TOKEN');
  }

  if (stored.is_revoked) {
    // Token reuse — possible theft. Revoke entire session for this user.
    await repo.revokeAllUserTokens(stored.user_id);
    throw new AppError('Token reuse detected — session revoked', 401, 'TOKEN_REUSED');
  }

  if (new Date(stored.expires_at) < new Date()) {
    throw new AppError('Refresh token expired', 401, 'TOKEN_EXPIRED');
  }

  if (!stored.is_active) {
    throw new AppError('Account is disabled', 403, 'ACCOUNT_DISABLED');
  }

  // Rotate: invalidate the used token and issue a new pair
  await repo.revokeRefreshToken(hashToken(incomingToken));

  const newAccessToken  = generateAccessToken(stored);
  const newRefreshToken = generateRefreshToken();

  await repo.saveRefreshToken(stored.user_id, hashToken(newRefreshToken), buildExpiresAt());

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};

const logout = async (refreshToken) => {
  if (!refreshToken) return;
  await repo.revokeRefreshToken(hashToken(refreshToken));
};

module.exports = { login, refresh, logout };
