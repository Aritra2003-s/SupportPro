/**
 * API Key Controller
 * Manages creation, listing, toggling, and revocation of external REST API keys.
 */

const crypto = require('crypto');
const Joi = require('joi');
const ApiKey = require('../models/ApiKey');
const { API_KEY_SCOPES } = require('../models/ApiKey');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const createApiKeySchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  scopes: Joi.array()
    .items(Joi.string().valid(...API_KEY_SCOPES))
    .min(1)
    .default(['tickets:read', 'reports:read', 'analytics:read']),
  expiresInDays: Joi.number().integer().min(1).max(3650).allow(null).optional(),
});

const getApiKeys = asyncHandler(async (req, res) => {
  const apiKeys = await ApiKey.find()
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  return ApiResponse.success(res, { apiKeys, availableScopes: API_KEY_SCOPES }, 'API keys retrieved');
});

const createApiKey = asyncHandler(async (req, res) => {
  const { error, value } = createApiKeySchema.validate(req.body);
  if (error) {
    throw ApiError.badRequest(error.details.map((d) => d.message).join(', '));
  }

  const rawKey = `sp_live_${crypto.randomBytes(24).toString('hex')}`;
  const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
  const keyPrefix = rawKey.slice(0, 16);

  const expiresAt = value.expiresInDays
    ? new Date(Date.now() + value.expiresInDays * 24 * 60 * 60 * 1000)
    : null;

  const created = await ApiKey.create({
    name: value.name,
    keyPrefix,
    keyHash,
    scopes: value.scopes,
    createdBy: req.user._id,
    expiresAt,
  });

  const record = created.toObject();
  delete record.keyHash;

  return ApiResponse.created(
    res,
    { apiKey: rawKey, keyRecord: record },
    'API key created. Copy it now — it will not be shown again.'
  );
});

const toggleApiKey = asyncHandler(async (req, res) => {
  const key = await ApiKey.findById(req.params.id);
  if (!key) throw ApiError.notFound('API key not found.');

  key.isActive = !key.isActive;
  await key.save();

  return ApiResponse.success(res, { keyRecord: key }, `API key ${key.isActive ? 'activated' : 'disabled'}`);
});

const deleteApiKey = asyncHandler(async (req, res) => {
  const key = await ApiKey.findByIdAndDelete(req.params.id);
  if (!key) throw ApiError.notFound('API key not found.');

  return ApiResponse.success(res, null, 'API key revoked');
});

module.exports = {
  getApiKeys,
  createApiKey,
  toggleApiKey,
  deleteApiKey,
};
