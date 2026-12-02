/**
 * Global Error Handler Middleware
 * Catches all errors passed via next(err) and sends a consistent JSON response.
 */

const ApiError = require('../utils/ApiError');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let error = { ...err, message: err.message };

  // Log the error in development for debugging
  if (process.env.NODE_ENV === 'development') {
    console.error('ERROR ❌', err);
  }

  // ---- Mongoose: Validation Error ----
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    error = ApiError.badRequest('Validation failed', errors);
  }

  // ---- Mongoose: Cast Error (bad ObjectId, etc.) ----
  if (err.name === 'CastError') {
    error = ApiError.badRequest(`Invalid ${err.path}: ${err.value}`);
  }

  // ---- Mongoose: Duplicate Key (code 11000) ----
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue).join(', ');
    error = ApiError.badRequest(
      `Duplicate value for field: ${field}. Please use another value.`
    );
  }

  // ---- JWT: Invalid Token ----
  if (err.name === 'JsonWebTokenError') {
    error = ApiError.unauthorized('Invalid token. Please log in again.');
  }

  // ---- JWT: Expired Token ----
  if (err.name === 'TokenExpiredError') {
    error = ApiError.unauthorized('Token has expired. Please log in again.');
  }

  // Build the response
  const statusCode = error.statusCode || 500;
  const response = {
    success: false,
    message: error.isOperational
      ? error.message
      : process.env.NODE_ENV === 'development'
        ? error.message
        : 'An unexpected error occurred',
    ...(error.errors && error.errors.length > 0 && { errors: error.errors }),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  };

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
