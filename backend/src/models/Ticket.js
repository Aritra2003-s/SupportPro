/**
 * Ticket Model
 * Core support ticket entity with auto-generated sequential ticketId,
 * SLA tracking, AI metadata, and soft deletion.
 */

const mongoose = require('mongoose');
const generateTicketId = require('../utils/generateTicketId');
const {
  TICKET_STATUS,
  TICKET_PRIORITY,
  TICKET_SOURCES,
  SENTIMENT_TYPES,
} = require('../utils/constants');

const ticketSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      unique: true,
    },
    subject: {
      type: String,
      required: [true, 'Ticket subject is required'],
      trim: true,
      maxlength: [200, 'Subject cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Ticket description is required'],
    },
    status: {
      type: String,
      enum: Object.values(TICKET_STATUS),
      default: TICKET_STATUS.OPEN,
    },
    priority: {
      type: String,
      enum: Object.values(TICKET_PRIORITY),
      default: TICKET_PRIORITY.MEDIUM,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    attachments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Attachment',
      },
    ],
    aiSuggestion: {
      type: String,
      default: '',
    },
    aiAnalysis: {
      category: { type: String, default: '' },
      priority: { type: String, default: '' },
      sentiment: { type: String, default: '' },
      summary: { type: String, default: '' },
      suggestedAction: { type: String, default: '' },
      analyzedAt: { type: Date, default: null },
    },
    sentiment: {
      type: String,
      enum: Object.values(SENTIMENT_TYPES),
      default: SENTIMENT_TYPES.NEUTRAL,
    },
    dueDate: {
      type: Date,
      default: null,
      alias: 'slaDeadline',
    },
    firstResponseDeadline: {
      type: Date,
      default: null,
    },
    isSlaBreached: {
      type: Boolean,
      default: false,
    },
    escalatedAt: {
      type: Date,
      default: null,
    },
    firstResponseAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    satisfaction: {
      rating: { type: Number, min: 1, max: 5 },
      feedback: { type: String, trim: true },
    },
    source: {
      type: String,
      enum: Object.values(TICKET_SOURCES),
      default: TICKET_SOURCES.WEB,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'tickets',
  }
);

// Auto-generate sequential ticketId on creation
ticketSchema.pre('save', async function () {
  if (this.isNew && !this.ticketId) {
    this.ticketId = await generateTicketId();
  }
});

// Indexes for common queries and full-text search
ticketSchema.index({ customer: 1, status: 1 });
ticketSchema.index({ assignedAgent: 1, status: 1 });
ticketSchema.index({ status: 1, priority: 1, createdAt: -1 });
ticketSchema.index({ dueDate: 1 });
ticketSchema.index({ subject: 'text', description: 'text' });

module.exports = mongoose.model('Ticket', ticketSchema);
