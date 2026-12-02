/**
 * SlaPolicy Model (collection: slaPolicies)
 * Defines configurable first response & resolution targets, business hours,
 * timezone, and auto-escalation conditions per priority level.
 */

const mongoose = require('mongoose');
const { TICKET_PRIORITY } = require('../utils/constants');

const slaPolicySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    priority: {
      type: String,
      enum: Object.values(TICKET_PRIORITY),
      required: true,
      unique: true,
    },
    responseTime: {
      type: Number, // First response target in minutes
      required: true,
      min: 1,
    },
    resolutionTime: {
      type: Number, // Resolution target in minutes
      required: true,
      min: 1,
    },
    businessHoursOnly: {
      type: Boolean,
      default: false,
    },
    businessHours: {
      timezone: { type: String, default: 'UTC' },
      startHour: { type: Number, default: 9, min: 0, max: 23 },
      endHour: { type: Number, default: 17, min: 1, max: 24 },
      workDays: { type: [Number], default: [1, 2, 3, 4, 5] }, // 0=Sun..6=Sat
    },
    autoEscalateOnBreach: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'slaPolicies',
  }
);

module.exports = mongoose.model('SlaPolicy', slaPolicySchema);
