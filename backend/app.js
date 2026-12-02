/**
 * Express Application Setup
 * Configures middleware stack, mounts routes, and sets up error handling.
 */

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./src/config/swagger');
const requestLogger = require('./src/middleware/requestLogger');
const { apiLimiter } = require('./src/middleware/rateLimiter');
const errorHandler = require('./src/middleware/errorHandler');
const ApiError = require('./src/utils/ApiError');
const routes = require('./src/routes');

const app = express();

// Trust Nginx / reverse proxy headers (X-Forwarded-For, X-Forwarded-Proto)
app.set('trust proxy', 1);

// --------------- Security & Parsing Middleware ---------------

// 1. Set security HTTP headers
app.use(helmet());

// 2. Enable CORS
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);

// 3. Body parser — JSON with 10mb limit
app.use(express.json({ limit: '10mb' }));

// 4. Body parser — URL-encoded
app.use(express.urlencoded({ extended: true }));

// 5. Cookie parser
app.use(cookieParser());

// 6. Data sanitization against NoSQL injection (Express 5 safe — mutates in-place)
app.use((req, res, next) => {
  if (req.body) mongoSanitize.sanitize(req.body);
  if (req.params) mongoSanitize.sanitize(req.params);
  if (req.query) mongoSanitize.sanitize(req.query);
  next();
});

// 7. Prevent HTTP parameter pollution
app.use(hpp());

// 8. Request logging
app.use(requestLogger);

// --------------- Routes ---------------

// 9. Rate limiting on all /api routes
app.use('/api', apiLimiter);

// 10. Mount API routes (both /api/v1 and /api aliases)
app.use('/api/v1', routes);
app.use('/api', routes);

// Mount Swagger/OpenAPI documentation
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.status(200).json(swaggerSpec);
});
app.use(
  '/api-docs',
  helmet({ contentSecurityPolicy: false }),
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'SupportPro API Documentation',
  })
);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --------------- Error Handling ---------------

// 11. 404 handler — catch requests to undefined routes
app.use((req, res, next) => {
  next(ApiError.notFound(`Route ${req.originalUrl} not found`));
});

// 12. Global error handler
app.use(errorHandler);

module.exports = app;
