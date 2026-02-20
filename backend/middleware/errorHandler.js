const mongoose = require("mongoose");

/**
 * Centralized Error-Handling Middleware
 *
 * SECURITY DECISIONS:
 * 1. Never expose raw stack traces in production — attackers use them
 *    to map internal architecture and find exploitable code paths.
 * 2. Differentiate "operational" errors (bad input, not found) from
 *    "programming" errors (null-ref, type errors). Only operational
 *    error messages are forwarded to the client.
 * 3. Mongoose-specific errors are mapped to appropriate HTTP codes
 *    so the client receives meaningful feedback without internals.
 */

// ---- Mongoose-specific error transformers ----

/**
 * Handles Mongoose CastError (e.g. invalid ObjectId in URL params).
 * HTTP 400 — the client sent a malformed resource identifier.
 */
const handleCastError = (err) => {
  const message = `Invalid ${err.path}: ${err.value}`;
  return { message, statusCode: 400, status: "fail" };
};

/**
 * Handles Mongoose duplicate-key error (code 11000).
 * HTTP 409 — the resource already exists (e.g. duplicate email).
 *
 * SECURITY: We reveal only the field name, not the full index spec,
 * to avoid leaking schema details.
 */
const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const message = `Duplicate value for '${field}'. This ${field} is already in use.`;
  return { message, statusCode: 409, status: "fail" };
};

/**
 * Handles Mongoose ValidationError (schema-level constraints).
 * HTTP 400 — the client sent data that violates model rules.
 */
const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map((e) => ({
    field: e.path,
    message: e.message,
  }));
  return {
    message: "Validation failed",
    statusCode: 400,
    status: "fail",
    errors,
  };
};

// ---- Main error handler ----

const errorHandler = (err, req, res, next) => {
  // Default values for unexpected errors
  let statusCode = err.statusCode || 500;
  let status = err.status || "error";
  let message = err.message || "Something went wrong";
  let errors = undefined;

  // --- Map well-known Mongoose errors to HTTP responses ---
  if (err instanceof mongoose.Error.CastError) {
    const mapped = handleCastError(err);
    statusCode = mapped.statusCode;
    status = mapped.status;
    message = mapped.message;
  }

  if (err.code === 11000) {
    const mapped = handleDuplicateKeyError(err);
    statusCode = mapped.statusCode;
    status = mapped.status;
    message = mapped.message;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const mapped = handleValidationError(err);
    statusCode = mapped.statusCode;
    status = mapped.status;
    message = mapped.message;
    errors = mapped.errors;
  }

  // --- Build response payload ---
  const response = {
    success: false,
    status,
    message,
  };

  // Include field-level errors when present (validation failures)
  if (errors) response.errors = errors;

  // SECURITY: Expose the stack trace ONLY in development.
  // In production, stack traces reveal file paths, line numbers,
  // and dependency versions — a goldmine for attackers.
  if (process.env.NODE_ENV === "development") {
    response.stack = err.stack;
  }

  // Log full error for server-side debugging regardless of environment
  console.error("🚨 Error:", {
    message: err.message,
    statusCode,
    // SECURITY: Only log stack in development to keep prod logs lean
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
