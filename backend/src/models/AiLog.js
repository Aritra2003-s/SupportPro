/**
 * AiLog Model (collection: aiLogs)
 * Tracks OpenAI API usage, token consumption, latency, and errors.
 */

const mongoose = require('mongoose');

const aiLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      default: null,
    },
    feature: {
      type: String,
      enum: [
        'categorize',
        'analyze_ticket',
        'suggest_reply',
        'sentiment',
        'summarize',
        'duplicate_check',
        'chatbot',
      ],
      required: true,
    },
    model: {
      type: String,
      default: 'gpt-4o-mini',
    },
    promptTokens: { type: Number, default: 0 },
    completionTokens: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 },
    latencyMs: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['success', 'error', 'rate_limited'],
      default: 'success',
    },
    errorMessage: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    collection: 'aiLogs',
  }
);

aiLogSchema.index({ user: 1, createdAt: -1 });
aiLogSchema.index({ feature: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('AiLog', aiLogSchema);
