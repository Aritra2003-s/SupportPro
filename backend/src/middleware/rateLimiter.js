/**
 * Rate Limiter Middleware
 * Restricts repeated requests to public APIs and auth endpoints to prevent abuse,
 * while keeping local development and active SPA dashboard usage smooth.
 */

const rateLimit = require('express-rate-limit');

const isDev = process.env.NODE_ENV !== 'production';

/**
 * General API rate limiter — 1000 requests per 15-minute window in production,
 * skipped in local development to prevent false 429s during StrictMode/testing.
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 5000 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => isDev || req.path === '/health' || req.path === '/v1/health',
  message: {
    success: false,
    message: 'Too many requests. Please try again after a few minutes.',
  },
});

/**
 * Auth & public contact rate limiter — 30 requests per 15-minute window in production.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 200 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => isDev,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
});

/**
 * AI Assistant rate limiter — 60 requests per 15-minute window in production.
 */
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 300 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => isDev,
  message: {
    success: false,
    message: 'AI rate limit reached. Please wait a few minutes before retrying.',
  },
});

/**
 * Report export rate limiter — 40 exports per 15-minute window in production.
 */
const reportExportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 200 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => isDev,
  message: {
    success: false,
    message: 'Report export rate limit reached. Please wait a few minutes.',
  },
});

module.exports = { apiLimiter, authLimiter, aiLimiter, reportExportLimiter };
