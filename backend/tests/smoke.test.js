const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { PassThrough } = require('node:stream');
const http = require('node:http');

process.env.JWT_ACCESS_SECRET = 'test_access_secret_123';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_123';
process.env.NODE_ENV = 'test';

const app = require('../app');
const ApiError = require('../src/utils/ApiError');
const authorize = require('../src/middleware/authorize');
const { ROLES } = require('../src/utils/constants');
const {
  generateAccessToken,
  verifyAccessToken,
} = require('../src/utils/tokenUtils');
const { createTicketSchema } = require('../src/validators/ticketValidator');

const invokeApp = (method, url) =>
  new Promise((resolve, reject) => {
    const socket = new PassThrough();
    socket.remoteAddress = '127.0.0.1';
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.headers = { host: 'localhost' };

    const res = new http.ServerResponse(req);
    const chunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, ...args) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return origWrite(chunk, ...args);
    };
    res.end = (chunk, ...args) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      const bodyStr = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = JSON.parse(bodyStr);
      } catch {
        json = bodyStr;
      }
      origEnd(chunk, ...args);
      resolve({ status: res.statusCode, body: json });
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });
  });

describe('SupportPro Backend Smoke Tests', () => {
  it('should create operational ApiError instances', () => {
    const err = ApiError.badRequest('Invalid input');
    assert.equal(err.statusCode, 400);
    assert.equal(err.isOperational, true);
    assert.equal(err.message, 'Invalid input');
  });

  it('should sign and verify JWT access tokens', () => {
    const token = generateAccessToken({ id: 'user123', role: ROLES.AGENT });
    const decoded = verifyAccessToken(token);
    assert.equal(decoded.id, 'user123');
    assert.equal(decoded.role, ROLES.AGENT);
  });

  it('should validate createTicketSchema with Joi', () => {
    const { error } = createTicketSchema.validate({
      subject: 'Cannot log into portal',
      description: 'Getting 401 when signing in with valid credentials.',
      priority: 'HIGH',
    });
    assert.equal(error, undefined);

    const invalid = createTicketSchema.validate({ subject: 'Hi' });
    assert.ok(invalid.error);
  });

  it('GET /health should return 200 OK', async () => {
    const res = await invokeApp('GET', '/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('GET /api/v1/health should return 200 OK', async () => {
    const res = await invokeApp('GET', '/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });

  it('GET /api/v1/tickets?status=open without auth should return 401', async () => {
    const res = await invokeApp('GET', '/api/v1/tickets?status=open');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('GET /api/v1/nonexistent should return 404', async () => {
    const res = await invokeApp('GET', '/api/v1/nonexistent');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it('RBAC authorize middleware should enforce role permissions', () => {
    const adminOnly = authorize(ROLES.ADMIN);

    let errResult = null;
    adminOnly({ user: { role: ROLES.CUSTOMER } }, {}, (err) => {
      errResult = err;
    });
    assert.equal(errResult.statusCode, 403);

    let passResult = null;
    adminOnly({ user: { role: ROLES.ADMIN } }, {}, (err) => {
      passResult = err || 'allowed';
    });
    assert.equal(passResult, 'allowed');

    let agentResult = null;
    adminOnly({ user: { role: ROLES.AGENT } }, {}, (err) => {
      agentResult = err;
    });
    assert.equal(agentResult.statusCode, 403);
  });
});
