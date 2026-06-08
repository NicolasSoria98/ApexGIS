/**
 * Standardized API response helpers.
 * All endpoints should use these instead of calling res.json() directly
 * to ensure a consistent response envelope across the API.
 *
 * Success envelope:  { success: true,  data?, message? }
 * Error envelope:    { success: false, message, code? }
 */

const success = (res, data = null, statusCode = 200, message = null) => {
  const body = { success: true };
  if (message !== null) body.message = message;
  if (data    !== null) body.data    = data;
  return res.status(statusCode).json(body);
};

const created = (res, data, message = 'Resource created') =>
  success(res, data, 201, message);

const noContent = (res) => res.status(204).send();

const error = (res, message, statusCode = 500, code = null) => {
  const body = { success: false, message };
  if (code) body.code = code;
  return res.status(statusCode).json(body);
};

module.exports = { success, created, noContent, error };
