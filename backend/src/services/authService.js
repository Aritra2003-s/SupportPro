/**
 * Auth Service
 * Business logic for authentication, brute-force lockout, refresh token rotation,
 * and session management.
 */

const crypto = require('crypto');
const User = require('../models/User');
const Session = require('../models/Session');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../utils/constants');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  generateRandomToken,
} = require('../utils/tokenUtils');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

const sanitizeUser = (userDoc) => {
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  delete obj.passwordHash;
  delete obj.verifyToken;
  delete obj.resetToken;
  delete obj.resetExpires;
  delete obj.failedLoginAttempts;
  delete obj.lockUntil;
  return obj;
};

const createSessionAndTokens = async (user, meta = {}) => {
  const tokenPayload = { id: user._id, role: user.role };
  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken({ id: user._id });

  await Session.create({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    userAgent: meta.userAgent || 'Unknown',
    ip: meta.ip || 'Unknown',
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });

  return { accessToken, refreshToken };
};

const authService = {
  /**
   * Register a new customer account (always forces CUSTOMER role).
   */
  async register(userData) {
    const existingUser = await User.findOne({ email: userData.email });
    if (existingUser) {
      throw ApiError.badRequest('An account with this email already exists.');
    }

    const verifyToken = generateRandomToken();

    const user = await User.create({
      name: userData.name,
      email: userData.email,
      password: userData.password,
      phone: userData.phone || null,
      role: ROLES.CUSTOMER, // Never trust role supplied by frontend
      verifyToken: hashToken(verifyToken),
    });

    return { user: sanitizeUser(user), verifyToken };
  },

  /**
   * Log a user in with brute-force lockout protection and session creation.
   */
  async login(email, password, meta = {}, requestedRole = null) {
    const user = await User.findOne({ email }).select(
      '+passwordHash +failedLoginAttempts +lockUntil'
    );

    if (!user) {
      throw ApiError.unauthorized('Invalid email or password.');
    }

    if (!user.isActive) {
      throw ApiError.unauthorized('Your account has been deactivated.');
    }

    if (user.lockUntil && user.lockUntil > new Date()) {
      const minutesLeft = Math.ceil(
        (user.lockUntil.getTime() - Date.now()) / 60000
      );
      throw ApiError.unauthorized(
        `Account temporarily locked due to failed login attempts. Try again in ${minutesLeft} minute(s).`
      );
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        user.failedLoginAttempts = 0;
      }
      await user.save({ validateBeforeSave: false });
      throw ApiError.unauthorized('Invalid email or password.');
    }

    // Enforce portal role selection when provided by the login UI
    if (requestedRole && user.role !== requestedRole) {
      throw ApiError.forbidden(
        `This account has role ${user.role}. Please select ${user.role} to sign in.`
      );
    }

    // Reset lockout counters on successful login
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const { accessToken, refreshToken } = await createSessionAndTokens(
      user,
      meta
    );

    return { user: sanitizeUser(user), accessToken, refreshToken };
  },

  /**
   * Rotate refresh token and issue a new access token.
   */
  async refreshAccessToken(rawRefreshToken, meta = {}) {
    if (!rawRefreshToken) {
      throw ApiError.unauthorized('Refresh token missing.');
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(rawRefreshToken);
    } catch {
      throw ApiError.unauthorized('Invalid or expired refresh token.');
    }

    const tokenHash = hashToken(rawRefreshToken);
    const session = await Session.findOne({
      user: decoded.id,
      tokenHash,
      isRevoked: false,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      throw ApiError.unauthorized('Session expired or revoked. Please log in again.');
    }

    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      throw ApiError.unauthorized('User not found or inactive.');
    }

    // Rotate: revoke current session and issue a new one
    session.isRevoked = true;
    await session.save();

    const { accessToken, refreshToken } = await createSessionAndTokens(
      user,
      meta
    );

    return { user: sanitizeUser(user), accessToken, refreshToken };
  },

  /**
   * Revoke the current session on logout.
   */
  async logout(rawRefreshToken) {
    if (!rawRefreshToken) return;
    const tokenHash = hashToken(rawRefreshToken);
    await Session.findOneAndUpdate(
      { tokenHash, isRevoked: false },
      { $set: { isRevoked: true } }
    );
  },

  /**
   * Revoke all active sessions for a user.
   */
  async logoutAll(userId) {
    await Session.updateMany(
      { user: userId, isRevoked: false },
      { $set: { isRevoked: true } }
    );
  },

  /**
   * List active sessions for a user (never returns tokenHash).
   */
  async getSessions(userId) {
    return Session.find({
      user: userId,
      isRevoked: false,
      expiresAt: { $gt: new Date() },
    })
      .select('userAgent ip createdAt expiresAt')
      .sort({ createdAt: -1 });
  },

  /**
   * Revoke a specific session owned by the user.
   */
  async revokeSession(userId, sessionId) {
    const session = await Session.findOneAndUpdate(
      { _id: sessionId, user: userId, isRevoked: false },
      { $set: { isRevoked: true } },
      { new: true }
    );

    if (!session) {
      throw ApiError.notFound('Active session not found.');
    }
  },

  async getMe(userId) {
    const user = await User.findById(userId);
    if (!user) throw ApiError.notFound('User not found.');
    return sanitizeUser(user);
  },

  async updateProfile(userId, updateData) {
    const allowedFields = ['name', 'phone', 'department', 'avatar', 'preferences'];
    const sanitized = {};

    for (const key of allowedFields) {
      if (updateData[key] !== undefined) {
        sanitized[key] = updateData[key];
      }
    }

    const user = await User.findByIdAndUpdate(userId, sanitized, {
      new: true,
      runValidators: true,
    });

    if (!user) throw ApiError.notFound('User not found.');
    return sanitizeUser(user);
  },

  async changePassword(userId, currentPassword, newPassword) {
    const user = await User.findById(userId).select('+passwordHash');
    if (!user) throw ApiError.notFound('User not found.');

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      throw ApiError.badRequest('Current password is incorrect.');
    }

    user.password = newPassword;
    await user.save();
  },

  async forgotPassword(email) {
    const user = await User.findOne({ email });
    if (!user) return null;

    const resetToken = generateRandomToken();
    user.resetToken = hashToken(resetToken);
    user.resetExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 mins
    await user.save({ validateBeforeSave: false });

    return { user: sanitizeUser(user), resetToken };
  },

  async resetPassword(token, newPassword) {
    const hashed = hashToken(token);
    const user = await User.findOne({
      resetToken: hashed,
      resetExpires: { $gt: new Date() },
    });

    if (!user) {
      throw ApiError.badRequest('Invalid or expired password reset token.');
    }

    user.password = newPassword;
    user.resetToken = null;
    user.resetExpires = null;
    await user.save();

    // Revoke all existing sessions after password reset
    await this.logoutAll(user._id);
  },

  async verifyEmail(token) {
    const hashed = hashToken(token);
    const user = await User.findOne({ verifyToken: hashed });

    if (!user) {
      throw ApiError.badRequest('Invalid or expired verification token.');
    }

    user.isVerified = true;
    user.verifyToken = null;
    await user.save({ validateBeforeSave: false });
  },

  async resendVerification(email) {
    const user = await User.findOne({ email });
    if (!user || user.isVerified) return null;

    const verifyToken = generateRandomToken();
    user.verifyToken = hashToken(verifyToken);
    await user.save({ validateBeforeSave: false });

    return { user: sanitizeUser(user), verifyToken };
  },
};

module.exports = authService;
