const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { PassThrough } = require('node:stream');
const http = require('node:http');

process.env.JWT_ACCESS_SECRET = 'test_access_secret_123';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_123';
process.env.NODE_ENV = 'test';

const app = require('../app');
const User = require('../src/models/User');
const webhookService = require('../src/services/webhookService');
const { registerSchema, loginSchema } = require('../src/validators/authValidator');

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

describe('SupportPro Security, Three-Role RBAC & API Tests', () => {
  it('User model should only allow ADMIN, AGENT, and CUSTOMER roles', () => {
    const validUser = new User({
      name: 'Alice',
      email: 'alice@example.com',
      passwordHash: '$2b$12$examplehash123456789012345678901234567890123456',
      role: 'CUSTOMER',
    });
    assert.equal(validUser.validateSync(), undefined);

    const invalidUser = new User({
      name: 'Bob',
      email: 'bob@example.com',
      passwordHash: '$2b$12$examplehash123456789012345678901234567890123456',
      role: 'SUPER_ADMIN',
    });
    const err = invalidUser.validateSync();
    assert.ok(err && err.errors.role);
  });

  it('User serialization should strip passwordHash and sensitive tokens', () => {
    const user = new User({
      name: 'Admin',
      email: 'admin@example.com',
      passwordHash: 'secret_hash_value',
      role: 'ADMIN',
      resetToken: 'reset_123',
    });
    const json = user.toJSON();
    const obj = user.toObject();
    assert.equal(json.passwordHash, undefined);
    assert.equal(json.resetToken, undefined);
    assert.equal(obj.passwordHash, undefined);
    assert.equal(obj.resetToken, undefined);
  });

  it('registerSchema should reject role injection and weak passwords', () => {
    const roleInjection = registerSchema.validate({
      name: 'Mallory',
      email: 'mallory@example.com',
      password: 'Password@123',
      role: 'ADMIN',
    });
    assert.ok(roleInjection.error);

    const weakPass = registerSchema.validate({
      name: 'Mallory',
      email: 'mallory@example.com',
      password: 'weak',
    });
    assert.ok(weakPass.error);
  });

  it('loginSchema should validate optional role among ADMIN, AGENT, CUSTOMER', () => {
    const ok = loginSchema.validate({
      email: 'admin@supportpro.com',
      password: 'Password@123',
      role: 'ADMIN',
    });
    assert.equal(ok.error, undefined);

    const bad = loginSchema.validate({
      email: 'admin@supportpro.com',
      password: 'Password@123',
      role: 'SUPER_ADMIN',
    });
    assert.ok(bad.error);
  });

  it('Protected REST endpoints should require authentication (401)', async () => {
    const endpoints = [
      '/api/v1/analytics/admin',
      '/api/v1/users/agents',
      '/api/v1/knowledge-base',
      '/api/v1/notifications',
      '/api/v1/reports/daily',
    ];
    for (const ep of endpoints) {
      const res = await invokeApp('GET', ep);
      assert.equal(res.status, 401, `Expected 401 for ${ep}, got ${res.status}`);
    }
  });

  it('Webhook HMAC-SHA256 signature verification should validate authentic payloads', () => {
    const payload = { event: 'ticket.created', data: { ticketId: 'TKT-00001' } };
    const secret = 'whsec_test_secret_12345';
    const sig = webhookService.signPayload(payload, secret);
    assert.equal(webhookService.verifySignature(payload, sig, secret), true);
    assert.equal(
      webhookService.verifySignature({ ...payload, tampered: true }, sig, secret),
      false
    );
  });
});
