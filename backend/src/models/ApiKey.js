/**
 * ApiKey Model
 * Stores hashed API keys for external REST API integrations.
 */

const mongoose = require('mongoose');

const API_KEY_SCOPES = [
  'tickets:read',
  'tickets:write',
  'customers:read',
  'agents:read',
  'notifications:read',
  'reports:read',
  'analytics:read',
];

const apiKeySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'API key name is required'],
      trim: true,
      maxlength: 80,
    },
    keyPrefix: {
      type: String,
      required: true,
      trim: true,
    },
    keyHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    scopes: {
      type: [String],
      enum: API_KEY_SCOPES,
      default: ['tickets:read', 'reports:read', 'analytics:read'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    lastUsedAt: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'apiKeys',
  }
);

apiKeySchema.index({ createdBy: 1, createdAt: -1 });

module.exports = mongoose.model('ApiKey', apiKeySchema);
module.exports.API_KEY_SCOPES = API_KEY_SCOPES;
