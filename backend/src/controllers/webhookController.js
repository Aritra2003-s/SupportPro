const Joi = require('joi');
const webhookService = require('../services/webhookService');
const Webhook = require('../models/Webhook');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const WEBHOOK_EVENTS = [
  'ticket.created',
  'ticket.updated',
  'ticket.assigned',
  'ticket.resolved',
  'ticket.closed',
  'comment.added',
];

const webhookCreateSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  url: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .required(),
  events: Joi.array()
    .items(Joi.string().valid(...WEBHOOK_EVENTS))
    .min(1)
    .required(),
  maxRetries: Joi.number().integer().min(0).max(5).default(3),
  isActive: Joi.boolean().default(true),
});

const webhookUpdateSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).optional(),
  url: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .optional(),
  events: Joi.array()
    .items(Joi.string().valid(...WEBHOOK_EVENTS))
    .min(1)
    .optional(),
  maxRetries: Joi.number().integer().min(0).max(5).optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

const getWebhooks = asyncHandler(async (req, res) => {
  const webhooks = await webhookService.getWebhooks();
  return ApiResponse.success(res, { webhooks }, 'Webhooks retrieved');
});

const createWebhook = asyncHandler(async (req, res) => {
  const { error, value } = webhookCreateSchema.validate(req.body);
  if (error) {
    throw ApiError.badRequest(error.details.map((d) => d.message).join(', '));
  }
  const webhook = await webhookService.createWebhook(value);
  return ApiResponse.created(res, { webhook }, 'Webhook created');
});

const updateWebhook = asyncHandler(async (req, res) => {
  const { error, value } = webhookUpdateSchema.validate(req.body);
  if (error) {
    throw ApiError.badRequest(error.details.map((d) => d.message).join(', '));
  }
  const webhook = await webhookService.updateWebhook(req.params.id, value);
  return ApiResponse.success(res, { webhook }, 'Webhook updated');
});

const deleteWebhook = asyncHandler(async (req, res) => {
  await webhookService.deleteWebhook(req.params.id);
  return ApiResponse.success(res, null, 'Webhook deleted');
});

const getLogs = asyncHandler(async (req, res) => {
  const logs = await webhookService.getLogs(req.params.id);
  return ApiResponse.success(res, { logs }, 'Webhook logs retrieved');
});

const getAllLogs = asyncHandler(async (req, res) => {
  const logs = await webhookService.getAllLogs(Number(req.query.limit) || 50);
  return ApiResponse.success(res, { logs }, 'All webhook logs retrieved');
});

const retryLog = asyncHandler(async (req, res) => {
  const log = await webhookService.retryLog(req.params.logId);
  return ApiResponse.success(res, { log }, 'Webhook delivery retried');
});

const testWebhook = asyncHandler(async (req, res) => {
  const log = await webhookService.testWebhook(req.params.id);
  return ApiResponse.success(res, { log }, 'Test webhook dispatched');
});

const verifySignature = asyncHandler(async (req, res) => {
  const { payload, signature, secret, webhookId } = req.body || {};
  if (!payload || !signature) {
    throw ApiError.badRequest('payload and signature are required.');
  }

  let resolvedSecret = secret;
  if (!resolvedSecret && webhookId) {
    const wh = await Webhook.findById(webhookId);
    if (!wh) throw ApiError.notFound('Webhook not found.');
    resolvedSecret = wh.secret;
  }

  if (!resolvedSecret) {
    throw ApiError.badRequest('secret or webhookId is required.');
  }

  const valid = webhookService.verifySignature(
    payload,
    signature,
    resolvedSecret
  );
  return ApiResponse.success(res, { valid }, 'Signature verification completed');
});

module.exports = {
  getWebhooks,
  createWebhook,
  updateWebhook,
  deleteWebhook,
  getLogs,
  getAllLogs,
  retryLog,
  testWebhook,
  verifySignature,
};
