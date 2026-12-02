/**
 * SLA Service
 * Calculates timezone-aware response & resolution deadlines (with optional business hours),
 * detects SLA breaches, and triggers automatic escalation & notifications.
 */

const SlaPolicy = require('../models/SlaPolicy');
const Ticket = require('../models/Ticket');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const notificationService = require('./notificationService');
const { emitToRoom } = require('../config/socket');
const { ROLES, TICKET_STATUS, TICKET_PRIORITY } = require('../utils/constants');

const DEFAULT_SLA_POLICIES = [
  {
    name: 'Urgent Priority SLA',
    priority: TICKET_PRIORITY.URGENT,
    responseTime: 15,
    resolutionTime: 240,
    businessHoursOnly: false,
    autoEscalateOnBreach: true,
  },
  {
    name: 'High Priority SLA',
    priority: TICKET_PRIORITY.HIGH,
    responseTime: 60,
    resolutionTime: 480,
    businessHoursOnly: true,
    autoEscalateOnBreach: true,
  },
  {
    name: 'Medium Priority SLA',
    priority: TICKET_PRIORITY.MEDIUM,
    responseTime: 240,
    resolutionTime: 1440,
    businessHoursOnly: true,
    autoEscalateOnBreach: false,
  },
  {
    name: 'Low Priority SLA',
    priority: TICKET_PRIORITY.LOW,
    responseTime: 1440,
    resolutionTime: 4320,
    businessHoursOnly: true,
    autoEscalateOnBreach: false,
  },
];

const getLocalHourAndDay = (date, timeZone = 'UTC') => {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      hour: 'numeric',
      hour12: false,
    }).formatToParts(date);

    const weekdayStr = parts.find((p) => p.type === 'weekday')?.value;
    const hourNum = Number(parts.find((p) => p.type === 'hour')?.value || 0);
    const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: dayMap[weekdayStr] ?? date.getUTCDay(), hour: hourNum };
  } catch {
    return { day: date.getUTCDay(), hour: date.getUTCHours() };
  }
};

/**
 * Add minutes to a start date, optionally counting only business hours in the policy timezone.
 */
const calculateDeadline = (startDate, minutes, policy) => {
  if (!policy.businessHoursOnly) {
    return new Date(startDate.getTime() + minutes * 60 * 1000);
  }

  const {
    timezone = 'UTC',
    startHour = 9,
    endHour = 17,
    workDays = [1, 2, 3, 4, 5],
  } = policy.businessHours || {};

  let remaining = minutes;
  let cursor = new Date(startDate.getTime());
  const stepMinutes = 15; // 15-min precision keeps computation fast (< 500 iterations)
  let guard = 0;

  while (remaining > 0 && guard < 5000) {
    guard += 1;
    cursor = new Date(cursor.getTime() + stepMinutes * 60 * 1000);
    const { day, hour } = getLocalHourAndDay(cursor, timezone);
    if (workDays.includes(day) && hour >= startHour && hour < endHour) {
      remaining -= stepMinutes;
    }
  }

  return cursor;
};

const slaService = {
  async getPolicies() {
    let policies = await SlaPolicy.find().sort({ responseTime: 1 });
    if (policies.length === 0) {
      await SlaPolicy.insertMany(DEFAULT_SLA_POLICIES);
      policies = await SlaPolicy.find().sort({ responseTime: 1 });
    }
    return policies;
  },

  async upsertPolicy(data) {
    return SlaPolicy.findOneAndUpdate({ priority: data.priority }, data, {
      new: true,
      upsert: true,
      runValidators: true,
    });
  },

  /**
   * Assign firstResponseDeadline & dueDate (resolution deadline) to a ticket.
   */
  async assignSlaToTicket(ticket) {
    let policy = await SlaPolicy.findOne({
      priority: ticket.priority,
      isActive: true,
    });

    if (!policy) {
      await this.getPolicies();
      policy = await SlaPolicy.findOne({
        priority: ticket.priority,
        isActive: true,
      });
    }

    if (!policy) return ticket;

    const baseDate = ticket.createdAt || new Date();
    ticket.firstResponseDeadline = calculateDeadline(
      baseDate,
      policy.responseTime,
      policy
    );
    ticket.dueDate = calculateDeadline(
      baseDate,
      policy.resolutionTime,
      policy
    );
    await ticket.save();
    return ticket;
  },

  /**
   * Detect response & resolution SLA breaches, auto-escalate if configured,
   * log activity, and notify assigned agents & admins.
   */
  async checkSlaBreaches() {
    const now = new Date();
    const policies = await this.getPolicies();
    const policyMap = policies.reduce((acc, p) => {
      acc[p.priority] = p;
      return acc;
    }, {});

    const candidates = await Ticket.find({
      isDeleted: false,
      isSlaBreached: false,
      status: {
        $in: [
          TICKET_STATUS.OPEN,
          TICKET_STATUS.IN_PROGRESS,
          TICKET_STATUS.REOPENED,
        ],
      },
      $or: [
        { dueDate: { $lt: now } },
        {
          firstResponseAt: null,
          firstResponseDeadline: { $lt: now },
        },
      ],
    }).limit(50);

    if (candidates.length === 0) return 0;

    const admins = await User.find({
      role: { $in: [ROLES.ADMIN] },
      isActive: true,
    }).select('_id');

    for (const ticket of candidates) {
      const policy = policyMap[ticket.priority];
      ticket.isSlaBreached = true;

      const isResponseBreach =
        !ticket.firstResponseAt &&
        ticket.firstResponseDeadline &&
        ticket.firstResponseDeadline < now;

      let escalated = false;
      if (
        policy?.autoEscalateOnBreach &&
        ticket.status !== TICKET_STATUS.ESCALATED
      ) {
        ticket.status = TICKET_STATUS.ESCALATED;
        ticket.escalatedAt = now;
        escalated = true;
      }

      await ticket.save();

      await ActivityLog.create({
        ticket: ticket._id,
        performedBy: ticket.assignedAgent || admins[0]?._id || ticket.customer,
        action: escalated ? 'sla_auto_escalated' : 'sla_breached',
        description: `${
          isResponseBreach ? 'First response' : 'Resolution'
        } SLA breached${escalated ? ' — ticket auto-escalated' : ''}`,
      });

      emitToRoom(`ticket:${ticket._id}`, 'ticket:updated', ticket);
      emitToRoom('admins', 'ticket:updated', ticket);

      const targets = admins.map((a) => a._id);
      if (ticket.assignedAgent) targets.push(ticket.assignedAgent);

      await notificationService.notifyMany(targets, {
        type: 'ticket_updated',
        title: `SLA Breached: ${ticket.ticketId}`,
        message: `"${ticket.subject}" exceeded its ${
          isResponseBreach ? 'response' : 'resolution'
        } SLA.`,
        reference: ticket._id,
      });
    }

    return candidates.length;
  },
};

module.exports = slaService;
