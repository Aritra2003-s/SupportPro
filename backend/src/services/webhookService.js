/**
 * Webhook Service
 * Manages outgoing webhooks with HMAC-SHA256 signing, signature verification,
 * exponential-backoff retry mechanism, and delivery logging.
 */

const crypto = require('crypto');
const Webhook = require('../models/Webhook');
const WebhookLog = require('../models/WebhookLog');
const ApiError = require('../utils/ApiError');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const signPayload = (payload, secret) => {
  const serialized =
    typeof payload === 'string' ? payload : JSON.stringify(payload);
  return crypto.createHmac('sha256', secret).update(serialized).digest('hex');
};

const verifySignature = (payload, signature, secret) => {
  if (!signature || !secret) return false;
  const expected = signPayload(payload, secret);
  const sigBuf = Buffer.from(String(signature), 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
};

const sendAttempt = async (webhook, event, body, attempt) => {
  const startedAt = Date.now();
  const signature = signPayload(body, webhook.secret);
  let statusCode = 0;
  let responseText = '';
  let success = false;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(webhook.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-SupportPro-Event': event,
        'X-SupportPro-Signature': signature,
        'X-SupportPro-Attempt': String(attempt),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    statusCode = res.status;
    responseText = (await res.text()).slice(0, 500);
    success = res.ok;
  } catch (err) {
    responseText = err.message || 'Delivery failed';
  }

  return WebhookLog.create({
    webhook: webhook._id,
    event,
    statusCode,
    success,
    payload: body,
    response: responseText,
    attempt,
    durationMs: Date.now() - startedAt,
  });
};

const deliverWebhook = async (webhook, event, payload, { enableRetry = true } = {}) => {
  const body = {
    event,
    timestamp: new Date().toISOString(),
    data: payload,
  };

  const maxAttempts = enableRetry ? Math.max(1, (webhook.maxRetries ?? 3) + 1) : 1;
  let lastLog = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    lastLog = await sendAttempt(webhook, event, body, attempt);
    if (lastLog.success) {
      return lastLog;
    }
    if (attempt < maxAttempts) {
      const backoffMs = Math.min(500 * Math.pow(2, attempt - 1), 4000);
      await sleep(backoffMs);
    }
  }

  return lastLog;
};

const webhookService = {
  signPayload,
  verifySignature,

  async getWebhooks() {
    return Webhook.find().sort({ createdAt: -1 });
  },

  async createWebhook(data) {
    return Webhook.create(data);
  },

  async updateWebhook(id, data) {
    const webhook = await Webhook.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    });
    if (!webhook) throw ApiError.notFound('Webhook not found.');
    return webhook;
  },

  async deleteWebhook(id) {
    const webhook = await Webhook.findByIdAndDelete(id);
    if (!webhook) throw ApiError.notFound('Webhook not found.');
    await WebhookLog.deleteMany({ webhook: id });
  },

  async getLogs(webhookId) {
    return WebhookLog.find({ webhook: webhookId })
      .sort({ createdAt: -1 })
      .limit(50);
  },

  async getAllLogs(limit = 50) {
    return WebhookLog.find()
      .populate('webhook', 'name url')
      .sort({ createdAt: -1 })
      .limit(limit);
  },

  async retryLog(logId) {
    const log = await WebhookLog.findById(logId);
    if (!log) throw ApiError.notFound('Webhook log not found.');
    const webhook = await Webhook.findById(log.webhook);
    if (!webhook) throw ApiError.notFound('Webhook not found.');

    const payload = log.payload?.data ?? log.payload ?? {};
    return sendAttempt(webhook, log.event, {
      event: log.event,
      timestamp: new Date().toISOString(),
      data: payload,
    }, (log.attempt || 1) + 1);
  },

  async testWebhook(webhookId) {
    const webhook = await Webhook.findById(webhookId);
    if (!webhook) throw ApiError.notFound('Webhook not found.');

    return deliverWebhook(
      webhook,
      'ticket.created',
      {
        test: true,
        message: 'Test webhook delivery from SupportPro',
      },
      { enableRetry: false }
    );
  },

  /**
   * Dispatch an event to all active webhooks subscribed to it.
   */
  async dispatchEvent(event, payload) {
    try {
      const webhooks = await Webhook.find({ isActive: true, events: event });
      await Promise.all(
        webhooks.map((wh) => deliverWebhook(wh, event, payload))
      );
    } catch (err) {
      console.error(`Webhook dispatch error (${event}):`, err.message);
    }
  },
};

module.exports = webhookService;
