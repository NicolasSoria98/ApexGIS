class AppError extends Error {
  /**
   * @param {string} message   - Human-readable error description (safe to expose to clients)
   * @param {number} statusCode - HTTP status code
   * @param {string} [code]    - Machine-readable error code (e.g. 'USER_NOT_FOUND')
   */
  constructor(message, statusCode, code = null) {
    super(message);
    this.statusCode  = statusCode;
    this.code        = code;
    this.isOperational = true; // distinguishes known errors from unexpected crashes
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
