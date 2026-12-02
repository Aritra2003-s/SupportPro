const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { PassThrough } = require('node:stream');
const http = require('node:http');

process.env.JWT_ACCESS_SECRET = 'test_access_secret_123';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_123';
process.env.NODE_ENV = 'test';

const app = require('../app');
const User = require('../src/models/User');
const Session = require('../src/models/Session');
const authService = require('../src/services/authService');
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require('../src/validators/authValidator');

const invokeApp = (method, url, headers = {}) =>
  new Promise((resolve, reject) => {
    const socket = new PassThrough();
    socket.remoteAddress = '127.0.0.1';
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.headers = { host: 'localhost', ...headers };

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

describe('SupportPro Auth Flows & Role-Isolation Tests', () => {
  const originalFindOne = User.findOne;
  const originalUserCreate = User.create;
  const originalSessionCreate = Session.create;

  afterEach(() => {
    User.findOne = originalFindOne;
    User.create = originalUserCreate;
    Session.create = originalSessionCreate;
  });

  it('registerSchema rejects role injection (ADMIN/AGENT) and enforces strong password', () => {
    const injected = registerSchema.validate({
      name: 'Mallory',
      email: 'mallory@example.com',
      password: 'Password1!',
      phone: '+1 555 0100',
      role: 'ADMIN',
    });
    assert.ok(injected.error, 'registerSchema must reject explicit role field');

    const valid = registerSchema.validate({
      name: 'Alice Customer',
      email: 'alice@example.com',
      password: 'Password1!',
      phone: '+1 555 0100',
    });
    assert.equal(valid.error, undefined);
  });

  it('authService.register forces CUSTOMER role and rejects duplicate emails', async () => {
    User.findOne = async () => null;
    let createdPayload = null;
    User.create = async (data) => {
      createdPayload = data;
      return {
        _id: '507f1f77bcf86cd799439011',
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: data.role,
        passwordHash: 'hashed',
        toObject() {
          return { ...this };
        },
      };
    };

    const result = await authService.register({
      name: 'Bob Customer',
      email: 'bob@example.com',
      password: 'Password1!',
      phone: '+1 555 0199',
      role: 'ADMIN',
    });

    assert.equal(createdPayload.role, 'CUSTOMER');
    assert.equal(result.user.role, 'CUSTOMER');
    assert.equal(result.user.passwordHash, undefined);

    User.findOne = async () => ({ _id: 'existing' });
    await assert.rejects(
      () =>
        authService.register({
          name: 'Bob Customer',
          email: 'bob@example.com',
          password: 'Password1!',
        }),
      (err) => err.statusCode === 400
    );
  });

  it('authService.login succeeds for matching ADMIN, AGENT, and CUSTOMER roles', async () => {
    Session.create = async (doc) => doc;

    for (const role of ['ADMIN', 'AGENT', 'CUSTOMER']) {
      const mockUser = {
        _id: `user_${role.toLowerCase()}`,
        name: `${role} User`,
        email: `${role.toLowerCase()}@supportpro.test`,
        role,
        isActive: true,
        failedLoginAttempts: 0,
        lockUntil: null,
        passwordHash: 'secret_hash',
        comparePassword: async () => true,
        save: async () => {},
        toObject() {
          return { ...this };
        },
      };

      User.findOne = () => ({
        select: async () => mockUser,
      });

      const res = await authService.login(mockUser.email, 'Password1!', {}, role);
      assert.equal(res.user.role, role);
      assert.equal(res.user.passwordHash, undefined);
      assert.ok(res.accessToken);
      assert.ok(res.refreshToken);
    }
  });

  it('authService.login rejects cross-role login attempts with 403 Forbidden', async () => {
    const mismatchCases = [
      { actualRole: 'CUSTOMER', requestedRole: 'ADMIN' },
      { actualRole: 'AGENT', requestedRole: 'CUSTOMER' },
      { actualRole: 'ADMIN', requestedRole: 'AGENT' },
    ];

    for (const { actualRole, requestedRole } of mismatchCases) {
      const mockUser = {
        _id: 'user_mismatch',
        name: 'Mismatch User',
        email: 'user@supportpro.test',
        role: actualRole,
        isActive: true,
        failedLoginAttempts: 0,
        lockUntil: null,
        comparePassword: async () => true,
        save: async () => {},
      };

      User.findOne = () => ({
        select: async () => mockUser,
      });

      await assert.rejects(
        () => authService.login(mockUser.email, 'Password1!', {}, requestedRole),
        (err) => err.statusCode === 403 && err.message.includes(actualRole)
      );
    }
  });

  it('loginSchema only accepts ADMIN, AGENT, CUSTOMER and rejects SUPER_ADMIN', () => {
    for (const role of ['ADMIN', 'AGENT', 'CUSTOMER']) {
      const ok = loginSchema.validate({
        email: 'test@example.com',
        password: 'Password1!',
        role,
      });
      assert.equal(ok.error, undefined);
    }

    const bad = loginSchema.validate({
      email: 'test@example.com',
      password: 'Password1!',
      role: 'SUPER_ADMIN',
    });
    assert.ok(bad.error);
  });

  it('forgotPasswordSchema and resetPasswordSchema validate inputs properly', () => {
    assert.equal(
      forgotPasswordSchema.validate({ email: 'user@example.com' }).error,
      undefined
    );
    assert.ok(forgotPasswordSchema.validate({ email: 'invalid-email' }).error);

    assert.equal(
      resetPasswordSchema.validate({
        password: 'NewPassword1!',
        confirmPassword: 'NewPassword1!',
      }).error,
      undefined
    );
    assert.ok(
      resetPasswordSchema.validate({
        password: 'NewPassword1!',
        confirmPassword: 'Mismatch1!',
      }).error
    );
  });

  it('GET /api/v1/auth/me returns 401 when unauthenticated', async () => {
    const res = await invokeApp('GET', '/api/v1/auth/me');
    assert.equal(res.status, 401);
  });
});
