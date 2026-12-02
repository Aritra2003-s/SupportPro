/**
 * Webhook Model
 * Configures external HTTP endpoints subscribed to SupportPro events.
 */

const mongoose = require('mongoose');
const crypto = require('crypto');

const webhookSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Webhook name is required'],
      trim: true,
    },
    url: {
      type: String,
      required: [true, 'Webhook URL is required'],
      trim: true,
    },
    events: [
      {
        type: String,
        enum: [
          'ticket.created',
          'ticket.updated',
          'ticket.assigned',
          'ticket.resolved',
          'ticket.closed',
          'comment.added',
        ],
      },
    ],
    secret: {
      type: String,
      default: () => crypto.randomBytes(24).toString('hex'),
    },
    maxRetries: {
      type: Number,
      default: 3,
      min: 0,
      max: 5,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'webhookConfigurations',
  }
);

module.exports = mongoose.model('Webhook', webhookSchema);
