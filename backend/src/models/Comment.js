/**
 * Comment Model (collection: comments)
 * Represents public replies and internal agent notes on a ticket.
 * Internal notes (isInternalNote: true) are protected from customer access in commentService.
 */

const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      alias: 'author',
    },
    message: {
      type: String,
      required: [true, 'Comment message is required'],
      trim: true,
      alias: 'body',
    },
    isInternalNote: {
      type: Boolean,
      default: false,
      alias: 'isInternal',
    },
    attachments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Attachment',
      },
    ],
  },
  {
    timestamps: true,
    collection: 'comments',
  }
);

commentSchema.index({ ticket: 1, isInternalNote: 1, createdAt: 1 });

module.exports = mongoose.model('Comment', commentSchema);
