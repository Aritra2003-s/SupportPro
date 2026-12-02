const settingsService = require('../services/settingsService');
const slaService = require('../services/slaService');
const Session = require('../models/Session');
const Webhook = require('../models/Webhook');
const ApiKey = require('../models/ApiKey');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const getSettings = asyncHandler(async (req, res) => {
  const [settings, slaPolicies] = await Promise.all([
    settingsService.getSettings(),
    slaService.getPolicies(),
  ]);
  return ApiResponse.success(
    res,
    { settings, slaPolicies },
    'Settings retrieved'
  );
});

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await settingsService.updateSettings(req.body);
  return ApiResponse.success(res, { settings }, 'Settings updated');
});

const upsertSlaPolicy = asyncHandler(async (req, res) => {
  const policy = await slaService.upsertPolicy(req.body);
  return ApiResponse.success(res, { policy }, 'SLA policy saved');
});

const triggerSlaCheck = asyncHandler(async (req, res) => {
  const breachedCount = await slaService.checkSlaBreaches();
  return ApiResponse.success(
    res,
    { breachedCount },
    `SLA scan complete (${breachedCount} breach(es) processed)`
  );
});

const getIntegrationsStatus = asyncHandler(async (req, res) => {
  const [totalWebhooks, activeWebhooks, totalApiKeys, activeApiKeys] =
    await Promise.all([
      Webhook.countDocuments(),
      Webhook.countDocuments({ isActive: true }),
      ApiKey.countDocuments(),
      ApiKey.countDocuments({ isActive: true }),
    ]);

  const integrations = [
    {
      id: 'email',
      name: 'Email (SMTP / Nodemailer)',
      configured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
      detail: process.env.SMTP_HOST || 'Not configured (dev console fallback)',
      fromEmail: process.env.FROM_EMAIL || 'noreply@supportpro.com',
    },
    {
      id: 'openai',
      name: 'OpenAI API',
      configured: Boolean(
        process.env.OPENAI_API_KEY &&
          !process.env.OPENAI_API_KEY.startsWith('your_')
      ),
      detail: `Daily limit: ${process.env.AI_DAILY_LIMIT || 50} req/user`,
    },
    {
      id: 'cloudinary',
      name: 'Cloudinary Media Storage',
      configured: Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
          !process.env.CLOUDINARY_CLOUD_NAME.startsWith('your_')
      ),
      detail: process.env.CLOUDINARY_CLOUD_NAME || 'Local disk fallback',
    },
    {
      id: 'webhooks',
      name: 'Outgoing Webhooks (HMAC-SHA256)',
      configured: activeWebhooks > 0,
      detail: `${activeWebhooks} active / ${totalWebhooks} total endpoints`,
    },
    {
      id: 'api_keys',
      name: 'REST API Keys (X-API-Key)',
      configured: activeApiKeys > 0,
      detail: `${activeApiKeys} active / ${totalApiKeys} total keys`,
    },
  ];

  return ApiResponse.success(
    res,
    { integrations },
    'Integration status retrieved'
  );
});

const getActiveSessions = asyncHandler(async (req, res) => {
  const sessions = await Session.find({
    isRevoked: false,
    expiresAt: { $gt: new Date() },
  })
    .populate('user', 'name email role isActive')
    .sort({ updatedAt: -1 })
    .limit(50)
    .lean();

  return ApiResponse.success(res, { sessions }, 'Active sessions retrieved');
});

const revokeSession = asyncHandler(async (req, res) => {
  const session = await Session.findById(req.params.id);
  if (!session) throw ApiError.notFound('Session not found.');
  session.isRevoked = true;
  await session.save();
  return ApiResponse.success(res, null, 'Session revoked');
});

module.exports = {
  getSettings,
  updateSettings,
  upsertSlaPolicy,
  triggerSlaCheck,
  getIntegrationsStatus,
  getActiveSessions,
  revokeSession,
};
