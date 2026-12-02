/**
 * WorkflowRule Model
 * Defines automated ticket triage, assignment, and escalation rules.
 */

const mongoose = require('mongoose');

const workflowRuleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Workflow name is required'],
      trim: true,
    },
    trigger: {
      type: String,
      enum: ['ticket_created', 'ticket_updated', 'status_changed'],
      default: 'ticket_created',
    },
    conditions: {
      priority: { type: String, default: '' },
      category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        default: null,
      },
      keyword: { type: String, trim: true, default: '' },
    },
    actions: {
      assignAgent: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      setPriority: { type: String, default: '' },
      setStatus: { type: String, default: '' },
      addTag: { type: String, trim: true, default: '' },
    },
    priority: {
      type: Number,
      default: 1,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('WorkflowRule', workflowRuleSchema);
