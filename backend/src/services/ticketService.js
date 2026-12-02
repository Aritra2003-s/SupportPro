/**
 * Ticket Service
 * Business logic for ticket lifecycle, role-based scoping, filtering,
 * pagination, assignment, and activity logging.
 */

const Ticket = require('../models/Ticket');
const Attachment = require('../models/Attachment');
const ActivityLog = require('../models/ActivityLog');
const Category = require('../models/Category');
const User = require('../models/User');
const notificationService = require('./notificationService');
const workflowService = require('./workflowService');
const slaService = require('./slaService');
const webhookService = require('./webhookService');
const agentService = require('./agentService');
const { emitToRoom } = require('../config/socket');
const ApiError = require('../utils/ApiError');
const { ROLES, TICKET_STATUS } = require('../utils/constants');

const POPULATE_FIELDS = [
  { path: 'customer', select: 'name email avatar' },
  { path: 'assignedAgent', select: 'name email avatar department' },
  { path: 'category', select: 'name slug color' },
  { path: 'attachments', select: 'fileName fileUrl fileSize mimeType' },
];

const logActivity = async ({
  ticketId,
  userId,
  action,
  changes = {},
  description,
}) => {
  await ActivityLog.create({
    ticket: ticketId,
    performedBy: userId,
    action,
    changes,
    description,
  });
};

const assertTicketAccess = (ticket, user) => {
  if ([ROLES.ADMIN].includes(user.role)) return;

  if (
    user.role === ROLES.AGENT &&
    ticket.assignedAgent &&
    ticket.assignedAgent._id?.toString() === user._id.toString()
  ) {
    return;
  }

  if (
    user.role === ROLES.AGENT &&
    ticket.assignedAgent?.toString() === user._id.toString()
  ) {
    return;
  }

  if (
    user.role === ROLES.CUSTOMER &&
    (ticket.customer._id?.toString() === user._id.toString() ||
      ticket.customer?.toString() === user._id.toString())
  ) {
    return;
  }

  throw ApiError.forbidden('You do not have permission to access this ticket.');
};

const ticketService = {
  /**
   * List tickets scoped by user role, with filtering, search, and pagination.
   */
  async getTickets(query, user) {
    const {
      page = 1,
      limit = 10,
      status,
      priority,
      category,
      assignedAgent,
      slaStatus,
      createdFrom,
      createdTo,
      updatedFrom,
      updatedTo,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const filter = { isDeleted: false };

    // Role-based data scoping
    if (user.role === ROLES.CUSTOMER) {
      filter.customer = user._id;
    } else if (user.role === ROLES.AGENT) {
      filter.assignedAgent = user._id;
    } else if (assignedAgent && assignedAgent !== 'all') {
      filter.assignedAgent =
        assignedAgent === 'unassigned' ? null : assignedAgent;
    }

    if (status && status !== 'all') filter.status = status;
    if (priority && priority !== 'all') filter.priority = priority;
    if (category && category !== 'all') filter.category = category;

    if (slaStatus && slaStatus !== 'all') {
      const now = new Date();
      const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const activeStatuses = [
        TICKET_STATUS.OPEN,
        TICKET_STATUS.IN_PROGRESS,
        TICKET_STATUS.ESCALATED,
        TICKET_STATUS.REOPENED,
      ];
      if (slaStatus === 'breached') {
        filter.$and = [
          ...(filter.$and || []),
          { status: { $in: activeStatuses } },
          {
            $or: [
              { isSlaBreached: true },
              { dueDate: { $ne: null, $lt: now } },
            ],
          },
        ];
      } else if (slaStatus === 'at_risk') {
        filter.status = filter.status || { $in: activeStatuses };
        filter.isSlaBreached = false;
        filter.dueDate = { $gte: now, $lte: next24h };
      } else if (slaStatus === 'on_track') {
        filter.isSlaBreached = false;
        filter.$and = [
          ...(filter.$and || []),
          {
            $or: [
              { dueDate: null },
              { dueDate: { $gt: next24h } },
              { status: { $in: [TICKET_STATUS.RESOLVED, TICKET_STATUS.CLOSED] } },
            ],
          },
        ];
      }
    }

    if (createdFrom || createdTo) {
      filter.createdAt = {};
      if (createdFrom) filter.createdAt.$gte = new Date(createdFrom);
      if (createdTo) {
        const end = new Date(createdTo);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    if (updatedFrom || updatedTo) {
      filter.updatedAt = {};
      if (updatedFrom) filter.updatedAt.$gte = new Date(updatedFrom);
      if (updatedTo) {
        const end = new Date(updatedTo);
        end.setHours(23, 59, 59, 999);
        filter.updatedAt.$lte = end;
      }
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      const [matchingUsers, matchingCategories] = await Promise.all([
        User.find({ $or: [{ name: regex }, { email: regex }] }).select('_id'),
        Category.find({ name: regex }).select('_id'),
      ]);

      const userIds = matchingUsers.map((u) => u._id);
      const catIds = matchingCategories.map((c) => c._id);

      filter.$or = [
        { ticketId: regex },
        { subject: regex },
        { description: regex },
        ...(userIds.length > 0 ? [{ customer: { $in: userIds } }] : []),
        ...(catIds.length > 0 ? [{ category: { $in: catIds } }] : []),
      ];
    }

    const allowedSortFields = [
      'createdAt',
      'updatedAt',
      'priority',
      'status',
      'ticketId',
    ];
    const safeSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : 'createdAt';

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const sortOptions = {
      [safeSortBy]: sortOrder === 'asc' ? 1 : -1,
    };

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .populate(POPULATE_FIELDS)
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum),
      Ticket.countDocuments(filter),
    ]);

    return {
      tickets,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    };
  },

  /**
   * Get activity timeline for a specific ticket.
   */
  async getTicketActivity(ticketId, user) {
    const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
    if (!ticket) {
      throw ApiError.notFound('Ticket not found.');
    }

    assertTicketAccess(ticket, user);

    return ActivityLog.find({ ticket: ticket._id })
      .populate('performedBy', 'name email role avatar')
      .sort({ createdAt: -1 });
  },

  /**
   * Get single ticket details + activity timeline.
   */
  async getTicketById(ticketId, user) {
    const ticket = await Ticket.findOne({
      _id: ticketId,
      isDeleted: false,
    }).populate(POPULATE_FIELDS);

    if (!ticket) {
      throw ApiError.notFound('Ticket not found.');
    }

    assertTicketAccess(ticket, user);

    const activities = await ActivityLog.find({ ticket: ticket._id })
      .populate('performedBy', 'name email role avatar')
      .sort({ createdAt: -1 });

    return { ticket, activities };
  },

  /**
   * Create a new ticket and link any uploaded attachments.
   */
  async createTicket(data, user) {
    const isAdmin = [ROLES.ADMIN].includes(user.role);
    const customerId =
      isAdmin && data.customer ? data.customer : user._id;

    const payload = {
      subject: data.subject,
      description: data.description,
      priority: data.priority,
      tags: data.tags || [],
      attachments: data.attachments || [],
      source: data.source,
      customer: customerId,
    };

    if (data.category) payload.category = data.category;
    if (isAdmin && data.assignedAgent) {
      payload.assignedAgent = data.assignedAgent;
    }

    const ticket = await Ticket.create(payload);

    // Run workflow automation, optional round-robin auto-assign & SLA assignment
    await workflowService.executeWorkflows('ticket_created', ticket);
    if (!ticket.assignedAgent) {
      await agentService.autoAssignRoundRobin(ticket);
    }
    await slaService.assignSlaToTicket(ticket);

    // Link attachments to this ticket
    if (payload.attachments.length > 0) {
      await Attachment.updateMany(
        { _id: { $in: payload.attachments } },
        { $set: { ticket: ticket._id } }
      );
    }

    await logActivity({
      ticketId: ticket._id,
      userId: user._id,
      action: 'ticket_created',
      description: `${user.name} created ticket ${ticket.ticketId}`,
    });

    const populated = await Ticket.findById(ticket._id).populate(POPULATE_FIELDS);

    // Real-time event to admins + persistent notification + webhook
    emitToRoom('admins', 'ticket:created', populated);
    emitToRoom('admins', 'dashboard:statsUpdated', { ticketId: populated._id });
    if (populated.assignedAgent) {
      emitToRoom(`user:${populated.assignedAgent._id || populated.assignedAgent}`, 'ticket:assigned', populated);
    }
    webhookService.dispatchEvent('ticket.created', populated);
    const admins = await User.find({
      role: ROLES.ADMIN,
      isActive: true,
      _id: { $ne: user._id },
    }).select('_id');
    await notificationService.notifyMany(
      admins.map((a) => a._id),
      {
        type: 'ticket_created',
        title: `New Ticket ${populated.ticketId}`,
        message: `${user.name}: ${populated.subject}`,
        reference: populated._id,
      }
    );

    return populated;
  },

  /**
   * Update ticket details.
   */
  async updateTicket(ticketId, data, user) {
    const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
    if (!ticket) {
      throw ApiError.notFound('Ticket not found.');
    }

    assertTicketAccess(ticket, user);

    if (user.role === ROLES.CUSTOMER) {
      throw ApiError.forbidden('Customers cannot edit ticket properties directly.');
    }

    const allowedFields = [
      'subject',
      'description',
      'priority',
      'status',
      'category',
      'tags',
    ];
    if (user.role === ROLES.ADMIN) {
      allowedFields.push('assignedAgent');
    }

    const changes = {};
    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        changes[field] = { from: ticket[field], to: data[field] };
        ticket[field] = data[field] || null;
      }
    }

    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      userId: user._id,
      action: 'ticket_updated',
      changes,
      description: `${user.name} updated ticket details`,
    });

    const updated = await Ticket.findById(ticket._id).populate(POPULATE_FIELDS);
    webhookService.dispatchEvent('ticket.updated', updated);
    if (updated.status === TICKET_STATUS.RESOLVED) {
      webhookService.dispatchEvent('ticket.resolved', updated);
    } else if (updated.status === TICKET_STATUS.CLOSED) {
      webhookService.dispatchEvent('ticket.closed', updated);
    }

    return updated;
  },

  /**
   * Update ticket status with lifecycle validation and timestamps.
   */
  async updateStatus(ticketId, status, user) {
    const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
    if (!ticket) {
      throw ApiError.notFound('Ticket not found.');
    }

    assertTicketAccess(ticket, user);

    const ALLOWED_TRANSITIONS = {
      [TICKET_STATUS.OPEN]: [
        TICKET_STATUS.IN_PROGRESS,
        TICKET_STATUS.ESCALATED,
        TICKET_STATUS.RESOLVED,
        TICKET_STATUS.CLOSED,
      ],
      [TICKET_STATUS.IN_PROGRESS]: [
        TICKET_STATUS.RESOLVED,
        TICKET_STATUS.ESCALATED,
        TICKET_STATUS.CLOSED,
        TICKET_STATUS.OPEN,
      ],
      [TICKET_STATUS.ESCALATED]: [
        TICKET_STATUS.IN_PROGRESS,
        TICKET_STATUS.RESOLVED,
        TICKET_STATUS.CLOSED,
      ],
      [TICKET_STATUS.RESOLVED]: [TICKET_STATUS.CLOSED, TICKET_STATUS.REOPENED],
      [TICKET_STATUS.CLOSED]: [TICKET_STATUS.REOPENED],
      [TICKET_STATUS.REOPENED]: [
        TICKET_STATUS.IN_PROGRESS,
        TICKET_STATUS.ESCALATED,
        TICKET_STATUS.RESOLVED,
        TICKET_STATUS.CLOSED,
      ],
    };

    const previousStatus = ticket.status;
    if (
      previousStatus !== status &&
      ALLOWED_TRANSITIONS[previousStatus] &&
      !ALLOWED_TRANSITIONS[previousStatus].includes(status)
    ) {
      throw ApiError.badRequest(
        `Invalid status transition from "${previousStatus}" to "${status}".`
      );
    }

    ticket.status = status;

    if (status === TICKET_STATUS.RESOLVED && !ticket.resolvedAt) {
      ticket.resolvedAt = new Date();
    } else if (status === TICKET_STATUS.CLOSED && !ticket.closedAt) {
      ticket.closedAt = new Date();
    } else if (status === TICKET_STATUS.ESCALATED && !ticket.escalatedAt) {
      ticket.escalatedAt = new Date();
    } else if (
      status === TICKET_STATUS.OPEN ||
      status === TICKET_STATUS.REOPENED
    ) {
      ticket.resolvedAt = null;
      ticket.closedAt = null;
    }

    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      userId: user._id,
      action: 'status_changed',
      changes: { status: { from: previousStatus, to: status } },
      description: `${user.name} changed status from "${previousStatus}" to "${status}"`,
    });

    const updated = await Ticket.findById(ticket._id).populate(POPULATE_FIELDS);
    emitToRoom(`ticket:${ticket._id}`, 'ticket:updated', updated);
    emitToRoom(`ticket:${ticket._id}`, 'ticket:statusChanged', {
      ticketId: ticket._id,
      status,
      previousStatus,
      ticket: updated,
    });
    emitToRoom('admins', 'ticket:updated', updated);
    emitToRoom('admins', 'dashboard:statsUpdated', { ticketId: ticket._id, status });
    emitToRoom(`user:${ticket.customer}`, 'ticket:updated', updated);
    emitToRoom(`user:${ticket.customer}`, 'dashboard:statsUpdated', { ticketId: ticket._id, status });
    if (ticket.assignedAgent) {
      emitToRoom(`user:${ticket.assignedAgent}`, 'ticket:updated', updated);
      emitToRoom(`user:${ticket.assignedAgent}`, 'dashboard:statsUpdated', { ticketId: ticket._id, status });
    }
    if (status === TICKET_STATUS.RESOLVED) {
      emitToRoom(`ticket:${ticket._id}`, 'ticket:resolved', updated);
      emitToRoom(`user:${ticket.customer}`, 'ticket:resolved', updated);
    }

    if (ticket.customer.toString() !== user._id.toString()) {
      const isResolved = status === TICKET_STATUS.RESOLVED;
      await notificationService.createAndEmit({
        userId: ticket.customer,
        type: 'status_changed',
        title: isResolved
          ? `Ticket ${ticket.ticketId} Resolved`
          : `Ticket ${ticket.ticketId} Updated`,
        message: isResolved
          ? `Your ticket "${ticket.subject}" has been marked as resolved.`
          : `Status changed to ${status.replace(/_/g, ' ')}`,
        reference: ticket._id,
      });
    }

    webhookService.dispatchEvent('ticket.updated', updated);
    if (status === TICKET_STATUS.RESOLVED) {
      webhookService.dispatchEvent('ticket.resolved', updated);
    } else if (status === TICKET_STATUS.CLOSED) {
      webhookService.dispatchEvent('ticket.closed', updated);
    }

    return updated;
  },

  /**
   * Assign or unassign a ticket to a support agent (Admin only).
   */
  async assignTicket(ticketId, agentId, user) {
    const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
    if (!ticket) {
      throw ApiError.notFound('Ticket not found.');
    }

    let agentName = 'Unassigned';
    if (agentId) {
      const agent = await User.findOne({
        _id: agentId,
        role: { $in: [ROLES.AGENT, ROLES.ADMIN] },
        isActive: true,
      });
      if (!agent) {
        throw ApiError.badRequest('Selected agent not found or inactive.');
      }
      agentName = agent.name;
    }

    const previousAgent = ticket.assignedAgent;
    ticket.assignedAgent = agentId || null;

    if (agentId && ticket.status === TICKET_STATUS.OPEN) {
      ticket.status = TICKET_STATUS.IN_PROGRESS;
    }

    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      userId: user._id,
      action: 'ticket_assigned',
      changes: { assignedAgent: { from: previousAgent, to: agentId || null } },
      description: agentId
        ? `${user.name} assigned ticket to ${agentName}`
        : `${user.name} unassigned ticket`,
    });

    const updated = await Ticket.findById(ticket._id).populate(POPULATE_FIELDS);
    emitToRoom(`ticket:${ticket._id}`, 'ticket:updated', updated);
    emitToRoom('admins', 'ticket:updated', updated);
    emitToRoom('admins', 'dashboard:statsUpdated', { ticketId: ticket._id });

    if (agentId && agentId.toString() !== user._id.toString()) {
      emitToRoom(`user:${agentId}`, 'ticket:assigned', updated);
      await notificationService.createAndEmit({
        userId: agentId,
        type: 'ticket_assigned',
        title: `Assigned: ${ticket.ticketId}`,
        message: `You were assigned to "${ticket.subject}"`,
        reference: ticket._id,
      });
    }

    webhookService.dispatchEvent('ticket.assigned', updated);
    webhookService.dispatchEvent('ticket.updated', updated);

    return updated;
  },

  /**
   * Update ticket priority.
   */
  async updatePriority(ticketId, priority, user) {
    const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
    if (!ticket) {
      throw ApiError.notFound('Ticket not found.');
    }

    assertTicketAccess(ticket, user);

    const previousPriority = ticket.priority;
    ticket.priority = priority;
    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      userId: user._id,
      action: 'priority_changed',
      changes: { priority: { from: previousPriority, to: priority } },
      description: `${user.name} changed priority from "${previousPriority}" to "${priority}"`,
    });

    return Ticket.findById(ticket._id).populate(POPULATE_FIELDS);
  },

  /**
   * Soft delete a ticket (Admin only).
   */
  async deleteTicket(ticketId, user) {
    const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
    if (!ticket) {
      throw ApiError.notFound('Ticket not found.');
    }

    ticket.isDeleted = true;
    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      userId: user._id,
      action: 'ticket_deleted',
      description: `${user.name} deleted ticket ${ticket.ticketId}`,
    });
  },

  /**
   * Submit customer satisfaction rating for a resolved/closed ticket.
   */
  async submitSatisfaction(ticketId, { rating, feedback }, user) {
    const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
    if (!ticket) {
      throw ApiError.notFound('Ticket not found.');
    }

    if (ticket.customer.toString() !== user._id.toString()) {
      throw ApiError.forbidden('Only the ticket creator can submit feedback.');
    }

    if (
      ![TICKET_STATUS.RESOLVED, TICKET_STATUS.CLOSED].includes(ticket.status)
    ) {
      throw ApiError.badRequest(
        'Satisfaction feedback can only be submitted on resolved or closed tickets.'
      );
    }

    ticket.satisfaction = { rating, feedback };
    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      userId: user._id,
      action: 'satisfaction_submitted',
      description: `${user.name} rated support ${rating}/5`,
    });

    return Ticket.findById(ticket._id).populate(POPULATE_FIELDS);
  },

  /**
   * Bulk update status for multiple tickets.
   */
  async bulkUpdateStatus(ticketIds, status, user) {
    const filter = { _id: { $in: ticketIds }, isDeleted: false };
    if (user.role === ROLES.AGENT) {
      filter.assignedAgent = user._id;
    }

    const tickets = await Ticket.find(filter);
    if (tickets.length === 0) {
      throw ApiError.notFound('No accessible tickets found for bulk update.');
    }

    const now = new Date();
    for (const ticket of tickets) {
      const prev = ticket.status;
      ticket.status = status;
      if (status === TICKET_STATUS.RESOLVED && !ticket.resolvedAt) {
        ticket.resolvedAt = now;
      } else if (status === TICKET_STATUS.CLOSED && !ticket.closedAt) {
        ticket.closedAt = now;
      }
      await ticket.save();

      await logActivity({
        ticketId: ticket._id,
        userId: user._id,
        action: 'bulk_status_updated',
        changes: { status: { from: prev, to: status } },
        description: `${user.name} bulk-updated status to "${status}"`,
      });
    }

    return tickets.length;
  },

  /**
   * Bulk assign multiple tickets to an agent (Admin only).
   */
  async bulkAssignTickets(ticketIds, agentId, user) {
    let agentName = 'Unassigned';
    if (agentId) {
      const agent = await User.findOne({
        _id: agentId,
        role: { $in: [ROLES.AGENT, ROLES.ADMIN] },
        isActive: true,
      });
      if (!agent) {
        throw ApiError.badRequest('Selected agent not found or inactive.');
      }
      agentName = agent.name;
    }

    const tickets = await Ticket.find({
      _id: { $in: ticketIds },
      isDeleted: false,
    });
    if (tickets.length === 0) {
      throw ApiError.notFound('No tickets found for bulk assignment.');
    }

    for (const ticket of tickets) {
      ticket.assignedAgent = agentId || null;
      if (agentId && ticket.status === TICKET_STATUS.OPEN) {
        ticket.status = TICKET_STATUS.IN_PROGRESS;
      }
      await ticket.save();

      await logActivity({
        ticketId: ticket._id,
        userId: user._id,
        action: 'bulk_assigned',
        description: agentId
          ? `${user.name} bulk-assigned ticket to ${agentName}`
          : `${user.name} bulk-unassigned ticket`,
      });
    }

    return tickets.length;
  },

  /**
   * Allow customer to reopen their own resolved or closed ticket.
   */
  async reopenTicket(ticketId, user) {
    const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
    if (!ticket) throw ApiError.notFound('Ticket not found.');

    assertTicketAccess(ticket, user);

    if (
      ![TICKET_STATUS.RESOLVED, TICKET_STATUS.CLOSED].includes(ticket.status)
    ) {
      throw ApiError.badRequest(
        'Only resolved or closed tickets can be reopened.'
      );
    }

    const prev = ticket.status;
    ticket.status = TICKET_STATUS.REOPENED;
    ticket.resolvedAt = null;
    ticket.closedAt = null;
    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      userId: user._id,
      action: 'ticket_reopened',
      changes: { status: { from: prev, to: TICKET_STATUS.REOPENED } },
      description: `${user.name} reopened ticket ${ticket.ticketId}`,
    });

    const updated = await Ticket.findById(ticket._id).populate(POPULATE_FIELDS);
    emitToRoom(`ticket:${ticket._id}`, 'ticket:updated', updated);
    emitToRoom('admins', 'ticket:updated', updated);
    emitToRoom('admins', 'dashboard:statsUpdated', { ticketId: ticket._id });

    if (ticket.assignedAgent) {
      await notificationService.createAndEmit({
        userId: ticket.assignedAgent,
        type: 'status_changed',
        title: `Ticket Reopened: ${ticket.ticketId}`,
        message: `${user.name} reopened "${ticket.subject}"`,
        reference: ticket._id,
      });
    }

    webhookService.dispatchEvent('ticket.updated', updated);

    return updated;
  },

  /**
   * Allow customer to close their own open/in-progress/resolved ticket.
   */
  async closeTicket(ticketId, user) {
    const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
    if (!ticket) throw ApiError.notFound('Ticket not found.');

    assertTicketAccess(ticket, user);

    if (ticket.status === TICKET_STATUS.CLOSED) {
      throw ApiError.badRequest('Ticket is already closed.');
    }

    const prev = ticket.status;
    ticket.status = TICKET_STATUS.CLOSED;
    ticket.closedAt = new Date();
    if (!ticket.resolvedAt) ticket.resolvedAt = ticket.closedAt;
    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      userId: user._id,
      action: 'ticket_closed',
      changes: { status: { from: prev, to: TICKET_STATUS.CLOSED } },
      description: `${user.name} closed ticket ${ticket.ticketId}`,
    });

    const updated = await Ticket.findById(ticket._id).populate(POPULATE_FIELDS);
    emitToRoom(`ticket:${ticket._id}`, 'ticket:updated', updated);
    emitToRoom('admins', 'ticket:updated', updated);
    emitToRoom('admins', 'dashboard:statsUpdated', { ticketId: ticket._id });

    webhookService.dispatchEvent('ticket.updated', updated);
    webhookService.dispatchEvent('ticket.closed', updated);

    return updated;
  },

  /**
   * Escalate a ticket to URGENT priority and notify administrators.
   */
  async escalateTicket(ticketId, reason, user) {
    const ticket = await Ticket.findOne({ _id: ticketId, isDeleted: false });
    if (!ticket) throw ApiError.notFound('Ticket not found.');

    assertTicketAccess(ticket, user);

    const prevPriority = ticket.priority;
    ticket.priority = TICKET_PRIORITY.URGENT;
    ticket.status = TICKET_STATUS.ESCALATED;
    ticket.escalatedAt = new Date();
    if (!ticket.tags.includes('escalated')) {
      ticket.tags.push('escalated');
    }
    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      userId: user._id,
      action: 'ticket_escalated',
      changes: { priority: { from: prevPriority, to: TICKET_PRIORITY.URGENT } },
      description: `${user.name} escalated ticket${reason ? `: ${reason}` : ''}`,
    });

    const updated = await Ticket.findById(ticket._id).populate(POPULATE_FIELDS);
    emitToRoom(`ticket:${ticket._id}`, 'ticket:updated', updated);
    emitToRoom('admins', 'ticket:updated', updated);
    emitToRoom('admins', 'dashboard:statsUpdated', { ticketId: ticket._id });

    const admins = await User.find({
      role: { $in: [ROLES.ADMIN] },
      isActive: true,
    }).select('_id');
    await notificationService.notifyMany(
      admins.map((a) => a._id),
      {
        type: 'ticket_updated',
        title: `Escalated: ${ticket.ticketId}`,
        message: `${user.name} escalated "${ticket.subject}"`,
        reference: ticket._id,
      }
    );

    webhookService.dispatchEvent('ticket.updated', updated);

    return updated;
  },
};

module.exports = ticketService;
