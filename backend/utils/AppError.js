/**
 * Custom Application Error Class
 *
 * PURPOSE: Centralises error creation so every controller can throw
 * a typed error with a proper HTTP status code. The global error handler
 * catches these and sends a uniform JSON response.
 *
 * SECURITY DECISION: By standardising errors, we guarantee that raw
 * stack traces and internal details are never accidentally sent to the client.
 */
class AppError extends Error {
  /**
   * @param {string} message  — Human-readable error description (sent to client)
   * @param {number} statusCode — HTTP status code (e.g., 400, 404, 409, 500)
   */
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";

    // SECURITY: isOperational marks errors that we defined ourselves.
    // Non-operational errors (bugs, third-party failures) are treated
    // differently by the global handler — they never leak internals.
    this.isOperational = true;

    // Capture a clean stack trace that excludes this constructor frame.
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
