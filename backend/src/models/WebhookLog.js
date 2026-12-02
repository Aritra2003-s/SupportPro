/**
 * WebhookLog Model
 * Records delivery attempts and HTTP responses for outgoing webhooks.
 */

const mongoose = require('mongoose');

const webhookLogSchema = new mongoose.Schema(
  {
    webhook: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Webhook',
      required: true,
    },
    event: {
      type: String,
      required: true,
    },
    statusCode: {
      type: Number,
      default: 0,
    },
    success: {
      type: Boolean,
      default: false,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    response: {
      type: String,
      default: '',
    },
    attempt: {
      type: Number,
      default: 1,
    },
    durationMs: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    collection: 'webhookLogs',
  }
);

webhookLogSchema.index({ webhook: 1, createdAt: -1 });
webhookLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 }); // 30-day retention

module.exports = mongoose.model('WebhookLog', webhookLogSchema);
