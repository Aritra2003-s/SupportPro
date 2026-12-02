/**
 * Request Logger Middleware
 * Uses morgan for HTTP request logging.
 * 'dev' format in development, 'combined' in production.
 */

const morgan = require('morgan');

const requestLogger =
  process.env.NODE_ENV === 'production' ? morgan('combined') : morgan('dev');

module.exports = requestLogger;
