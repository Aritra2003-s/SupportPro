/**
 * Application-Wide Constants
 * Centralizes enums and magic strings used throughout the codebase.
 */

/** User roles */
const ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  AGENT: 'AGENT',
  CUSTOMER: 'CUSTOMER',
});

/** Ticket lifecycle statuses */
const TICKET_STATUS = Object.freeze({
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  ESCALATED: 'ESCALATED',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
  REOPENED: 'REOPENED',
});

/** Ticket priority levels */
const TICKET_PRIORITY = Object.freeze({
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
});

/** Agent availability states */
const AGENT_AVAILABILITY = Object.freeze({
  AVAILABLE: 'available',
  BUSY: 'busy',
  OFFLINE: 'offline',
});

/** Channels through which tickets can originate */
const TICKET_SOURCES = Object.freeze({
  WEB: 'web',
  EMAIL: 'email',
  CHAT: 'chat',
  PHONE: 'phone',
  API: 'api',
});

/** AI-detected sentiment labels */
const SENTIMENT_TYPES = Object.freeze({
  POSITIVE: 'positive',
  NEUTRAL: 'neutral',
  NEGATIVE: 'negative',
  FRUSTRATED: 'frustrated',
});

module.exports = {
  ROLES,
  TICKET_STATUS,
  TICKET_PRIORITY,
  AGENT_AVAILABILITY,
  TICKET_SOURCES,
  SENTIMENT_TYPES,
};
