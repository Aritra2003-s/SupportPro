/**
 * Agent Management Service
 * Handles agent CRUD, workload aggregation, availability,
 * performance analytics, and round-robin auto-assignment.
 */

const mongoose = require('mongoose');
const User = require('../models/User');
const Ticket = require('../models/Ticket');
const ActivityLog = require('../models/ActivityLog');
const Setting = require('../models/Setting');
const ApiError = require('../utils/ApiError');
const { ROLES, TICKET_STATUS } = require('../utils/constants');

const ACTIVE_STATUSES = [
  TICKET_STATUS.OPEN,
  TICKET_STATUS.IN_PROGRESS,
  TICKET_STATUS.REOPENED,
];

const agentService = {
  /**
   * List agents with search, availability/status filters, and live workload counts.
   */
  async listAgents({ search = '', availability = 'all', status = 'all' } = {}) {
    const filter = {
      role: { $in: [ROLES.AGENT, ROLES.ADMIN] },
      isDeleted: { $ne: true },
    };

    if (availability && availability !== 'all') {
      filter.agentAvailability = availability;
    }
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { department: regex }];
    }

    const agents = await User.find(filter)
      .populate('assignedCategories', 'name')
      .select(
        'name email role department phone avatar isActive agentAvailability maxTicketCapacity skills assignedCategories lastAssignedAt createdAt'
      )
      .sort({ name: 1 })
      .lean();

    const agentIds = agents.map((a) => a._id);
    const workloadAgg =
      agentIds.length > 0
        ? await Ticket.aggregate([
            {
              $match: {
                assignedAgent: { $in: agentIds },
                isDeleted: false,
              },
            },
            {
              $group: {
                _id: '$assignedAgent',
                totalAssigned: { $sum: 1 },
                openCount: {
                  $sum: {
                    $cond: [{ $in: ['$status', ACTIVE_STATUSES] }, 1, 0],
                  },
                },
                resolvedCount: {
                  $sum: {
                    $cond: [
                      {
                        $in: [
                          '$status',
                          [TICKET_STATUS.RESOLVED, TICKET_STATUS.CLOSED],
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ])
        : [];

    const workloadMap = workloadAgg.reduce((acc, w) => {
      acc[w._id.toString()] = w;
      return acc;
    }, {});

    return agents.map((ag) => {
      const w = workloadMap[ag._id.toString()] || {};
      return {
        ...ag,
        totalAssigned: w.totalAssigned || 0,
        openCount: w.openCount || 0,
        resolvedCount: w.resolvedCount || 0,
      };
    });
  },

  /**
   * Get detailed agent profile, 6 performance metrics, assigned tickets, and history.
   */
  async getAgentDetails(agentId) {
    const agent = await User.findOne({
      _id: agentId,
      role: { $in: [ROLES.AGENT, ROLES.ADMIN] },
      isDeleted: { $ne: true },
    })
      .populate('assignedCategories', 'name color')
      .select(
        'name email role department phone avatar isActive agentAvailability maxTicketCapacity skills assignedCategories lastLogin createdAt'
      )
      .lean();

    if (!agent) {
      throw ApiError.notFound('Agent not found.');
    }

    const agentObjId = new mongoose.Types.ObjectId(agentId);
    const now = new Date();

    const [
      statusCounts,
      overdueTickets,
      avgResolutionAgg,
      assignedTickets,
      assignmentHistory,
    ] = await Promise.all([
      Ticket.aggregate([
        { $match: { assignedAgent: agentObjId, isDeleted: false } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Ticket.countDocuments({
        assignedAgent: agentObjId,
        isDeleted: false,
        dueDate: { $lt: now },
        status: { $in: ACTIVE_STATUSES },
      }),
      Ticket.aggregate([
        {
          $match: {
            assignedAgent: agentObjId,
            isDeleted: false,
            resolvedAt: { $ne: null },
          },
        },
        {
          $project: {
            hoursToResolve: {
              $divide: [
                { $subtract: ['$resolvedAt', '$createdAt'] },
                1000 * 60 * 60,
              ],
            },
          },
        },
        { $group: { _id: null, avgHours: { $avg: '$hoursToResolve' } } },
      ]),
      Ticket.find({ assignedAgent: agentObjId, isDeleted: false })
        .populate('customer', 'name email')
        .populate('category', 'name color')
        .sort({ updatedAt: -1 })
        .limit(12)
        .lean(),
      ActivityLog.find({
        action: { $in: ['ticket_assigned', 'bulk_assigned', 'status_changed'] },
        $or: [
          { performedBy: agentObjId },
          { 'changes.assignedAgent.to': agentId.toString() },
        ],
      })
        .populate('ticket', 'ticketId subject')
        .populate('performedBy', 'name')
        .sort({ createdAt: -1 })
        .limit(15)
        .lean(),
    ]);

    const statusMap = statusCounts.reduce((acc, s) => {
      acc[s._id] = s.count;
      return acc;
    }, {});

    const totalAssigned = Object.values(statusMap).reduce((a, b) => a + b, 0);
    const openTickets =
      (statusMap[TICKET_STATUS.OPEN] || 0) +
      (statusMap[TICKET_STATUS.REOPENED] || 0);
    const inProgressTickets = statusMap[TICKET_STATUS.IN_PROGRESS] || 0;
    const resolvedTickets =
      (statusMap[TICKET_STATUS.RESOLVED] || 0) +
      (statusMap[TICKET_STATUS.CLOSED] || 0);

    return {
      agent,
      metrics: {
        totalAssigned,
        openTickets,
        inProgressTickets,
        resolvedTickets,
        overdueTickets,
        avgResolutionHours: avgResolutionAgg[0]?.avgHours
          ? Number(avgResolutionAgg[0].avgHours.toFixed(1))
          : 0,
      },
      assignedTickets,
      assignmentHistory,
    };
  },

  async createAgent(data) {
    const normalizedEmail = data.email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw ApiError.badRequest('A user with this email already exists.');
    }

    const agent = await User.create({
      name: data.name,
      email: normalizedEmail,
      password: data.password,
      role: ROLES.AGENT,
      department: data.department || 'Technical Support',
      phone: data.phone || null,
      agentAvailability: data.agentAvailability || 'available',
      maxTicketCapacity: data.maxTicketCapacity || 15,
      skills: data.skills || [],
      assignedCategories: data.assignedCategories || [],
      isActive: true,
      isVerified: true,
    });

    const obj = agent.toObject();
    delete obj.passwordHash;
    return obj;
  },

  async updateAgent(agentId, data) {
    const agent = await User.findOne({
      _id: agentId,
      role: { $in: [ROLES.AGENT, ROLES.ADMIN] },
      isDeleted: { $ne: true },
    });

    if (!agent) {
      throw ApiError.notFound('Agent not found.');
    }

    const fields = [
      'name',
      'department',
      'phone',
      'agentAvailability',
      'maxTicketCapacity',
      'skills',
      'assignedCategories',
      'isActive',
    ];

    for (const f of fields) {
      if (data[f] !== undefined) agent[f] = data[f];
    }

    await agent.save();
    return agent;
  },

  async updateAvailability(agentId, agentAvailability, currentUser) {
    const isAdmin = [ROLES.ADMIN].includes(currentUser.role);
    if (!isAdmin && currentUser._id.toString() !== agentId.toString()) {
      throw ApiError.forbidden('You can only update your own availability.');
    }

    const agent = await User.findOneAndUpdate(
      { _id: agentId, isDeleted: { $ne: true } },
      { $set: { agentAvailability } },
      { new: true }
    ).select('name email agentAvailability');

    if (!agent) {
      throw ApiError.notFound('Agent not found.');
    }

    return agent;
  },

  /**
   * Optional Round-Robin Auto-Assignment Strategy.
   * Considers: active status, availability, current workload < maxTicketCapacity,
   * and prefers matching category/skills before falling back to any eligible agent.
   */
  async autoAssignRoundRobin(ticket) {
    const autoSetting = await Setting.findOne({ key: 'auto_assign_enabled' });
    if (autoSetting && autoSetting.value === false) {
      return null;
    }

    const candidates = await User.find({
      role: ROLES.AGENT,
      isActive: true,
      isDeleted: { $ne: true },
      agentAvailability: 'available',
    })
      .sort({ lastAssignedAt: 1, createdAt: 1 })
      .lean();

    if (candidates.length === 0) return null;

    const workloadAgg = await Ticket.aggregate([
      {
        $match: {
          assignedAgent: { $in: candidates.map((c) => c._id) },
          isDeleted: false,
          status: { $in: ACTIVE_STATUSES },
        },
      },
      { $group: { _id: '$assignedAgent', openCount: { $sum: 1 } } },
    ]);

    const openMap = workloadAgg.reduce((acc, w) => {
      acc[w._id.toString()] = w.openCount;
      return acc;
    }, {});

    const eligible = candidates.filter((ag) => {
      const openCount = openMap[ag._id.toString()] || 0;
      const cap = ag.maxTicketCapacity || 15;
      return openCount < cap;
    });

    if (eligible.length === 0) return null;

    // Prefer skill or category match, maintaining round-robin order
    const ticketTags = (ticket.tags || []).map((t) => t.toLowerCase());
    const matched = eligible.find((ag) => {
      const catMatch =
        ticket.category &&
        (ag.assignedCategories || []).some(
          (c) => c.toString() === ticket.category.toString()
        );
      const skillMatch =
        ticketTags.length > 0 &&
        (ag.skills || []).some((s) => ticketTags.includes(s.toLowerCase()));
      return catMatch || skillMatch;
    });

    const chosen = matched || eligible[0];

    await User.findByIdAndUpdate(chosen._id, {
      $set: { lastAssignedAt: new Date() },
    });

    ticket.assignedAgent = chosen._id;
    if (ticket.status === TICKET_STATUS.OPEN) {
      ticket.status = TICKET_STATUS.IN_PROGRESS;
    }
    await ticket.save();

    await ActivityLog.create({
      ticket: ticket._id,
      performedBy: chosen._id,
      action: 'ticket_assigned',
      changes: { assignedAgent: { from: null, to: chosen._id.toString() } },
      description: `Auto-assigned to ${chosen.name} (round-robin)`,
    });

    return chosen;
  },
};

module.exports = agentService;
