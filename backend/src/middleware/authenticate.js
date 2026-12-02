/**
 * Authentication Middleware
 * Extracts and verifies JWT from the Authorization header or cookies.
 * Attaches the authenticated user to req.user.
 */

const crypto = require('crypto');
const { verifyAccessToken } = require('../utils/tokenUtils');
const ApiError = require('../utils/ApiError');
const User = require('../models/User');
const ApiKey = require('../models/ApiKey');
const asyncHandler = require('../utils/asyncHandler');

const authenticate = asyncHandler(async (req, res, next) => {
  // 0. Check X-API-Key header for external REST API integrations
  const rawApiKey = req.headers['x-api-key'];
  if (rawApiKey) {
    const keyHash = crypto
      .createHash('sha256')
      .update(String(rawApiKey).trim())
      .digest('hex');

    const apiKeyRecord = await ApiKey.findOne({ keyHash, isActive: true })
      .populate('createdBy');

    if (!apiKeyRecord || !apiKeyRecord.createdBy) {
      throw ApiError.unauthorized('Invalid or inactive API key.');
    }

    if (apiKeyRecord.expiresAt && apiKeyRecord.expiresAt < new Date()) {
      throw ApiError.unauthorized('API key has expired.');
    }

    if (!apiKeyRecord.createdBy.isActive) {
      throw ApiError.unauthorized('API key owner account is deactivated.');
    }

    // Update lastUsedAt asynchronously
    ApiKey.updateOne(
      { _id: apiKeyRecord._id },
      { $set: { lastUsedAt: new Date() } }
    ).catch(() => {});

    req.user = apiKeyRecord.createdBy;
    req.apiKey = apiKeyRecord;
    return next();
  }

  let token;

  // 1. Check Authorization header (Bearer <token>)
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  // 2. Fall back to cookie
  if (!token && req.cookies && req.cookies.accessToken) {
    token = req.cookies.accessToken;
  }

  // No token found
  if (!token) {
    throw ApiError.unauthorized('Not authenticated. Please log in.');
  }

  // Verify the token
  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (error) {
    throw ApiError.unauthorized('Invalid or expired token. Please log in again.');
  }

  // Find the user — ensure they still exist and are active
  const user = await User.findById(decoded.id);

  if (!user) {
    throw ApiError.unauthorized('User belonging to this token no longer exists.');
  }

  if (!user.isActive) {
    throw ApiError.unauthorized('Your account has been deactivated.');
  }

  // Attach user to the request
  req.user = user;
  next();
});

module.exports = authenticate;
module.exports.authenticateUser = authenticate;
