/**
 * Notification Model (collection: notifications)
 * Stores persistent in-app notifications with 90-day TTL retention.
 */

const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      alias: 'user',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: [
        'ticket_created',
        'ticket_assigned',
        'ticket_updated',
        'status_changed',
        'comment_added',
      ],
      required: true,
    },
    relatedTicket: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'refModel',
      default: null,
      alias: 'reference',
    },
    refModel: {
      type: String,
      enum: ['Ticket', null],
      default: 'Ticket',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'notifications',
  }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 }); // 90-day retention

module.exports = mongoose.model('Notification', notificationSchema);
