/**
 * Analytics Service
 * Aggregates ticket, agent, and customer metrics for role-based dashboards.
 */

const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const Comment = require('../models/Comment');
const { ROLES, TICKET_STATUS, TICKET_PRIORITY } = require('../utils/constants');

const analyticsService = {
  /**
   * Dashboard summary for a Customer.
   */
  async getCustomerDashboard(customerId) {
    const custObjId = new mongoose.Types.ObjectId(customerId);
    const baseMatch = {
      customer: custObjId,
      isDeleted: false,
    };

    const [statusCounts, recentTickets, notifications] = await Promise.all([
      Ticket.aggregate([
        { $match: baseMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Ticket.find(baseMatch)
        .populate('category', 'name color')
        .populate('assignedAgent', 'name email avatar')
        .sort({ updatedAt: -1 })
        .limit(6)
        .lean(),
      Notification.find({ recipient: custObjId })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const countsMap = statusCounts.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    const total = Object.values(countsMap).reduce((sum, n) => sum + n, 0);
    const open =
      (countsMap[TICKET_STATUS.OPEN] || 0) +
      (countsMap[TICKET_STATUS.REOPENED] || 0);
    const inProgress = countsMap[TICKET_STATUS.IN_PROGRESS] || 0;
    const resolved =
      (countsMap[TICKET_STATUS.RESOLVED] || 0) +
      (countsMap[TICKET_STATUS.CLOSED] || 0);

    const customerTicketIds = await Ticket.find(baseMatch).distinct('_id');
    const recentActivities =
      customerTicketIds.length > 0
        ? await ActivityLog.find({
            ticket: { $in: customerTicketIds },
            action: { $nin: ['INTERNAL_NOTE_ADDED', 'INTERNAL_NOTE'] },
          })
            .populate('ticket', 'ticketId subject')
            .populate('performedBy', 'name role')
            .sort({ createdAt: -1 })
            .limit(8)
            .lean()
        : [];

    return {
      stats: { total, open, inProgress, resolved },
      statusBreakdown: statusCounts.map((s) => ({
        name: s._id,
        value: s.count,
      })),
      recentTickets,
      notifications,
      recentActivities,
    };
  },

  /**
   * Dashboard summary for a Support Agent.
   */
  async getAgentDashboard(agentId, range = 'all') {
    const baseMatch = {
      assignedAgent: new mongoose.Types.ObjectId(agentId),
      isDeleted: false,
    };
    if (range && range !== 'all') {
      const days = range === '90d' ? 90 : range === '7d' ? 7 : 30;
      const since = new Date();
      since.setDate(since.getDate() - (days - 1));
      since.setHours(0, 0, 0, 0);
      baseMatch.createdAt = { $gte: since };
    }
    const now = new Date();
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    const [
      statusCounts,
      priorityCounts,
      overdueCount,
      resolvedTodayCount,
      avgResolutionAgg,
      ratingAgg,
      recentTickets,
    ] = await Promise.all([
      Ticket.aggregate([
        { $match: baseMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: baseMatch },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Ticket.countDocuments({
        ...baseMatch,
        dueDate: { $lt: now },
        status: {
          $in: [
            TICKET_STATUS.OPEN,
            TICKET_STATUS.IN_PROGRESS,
            TICKET_STATUS.ESCALATED,
            TICKET_STATUS.REOPENED,
          ],
        },
      }),
      Ticket.countDocuments({
        ...baseMatch,
        resolvedAt: { $gte: startOfToday },
      }),
      Ticket.aggregate([
        { $match: { ...baseMatch, resolvedAt: { $ne: null } } },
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
      Ticket.aggregate([
        {
          $match: {
            ...baseMatch,
            'satisfaction.rating': { $exists: true, $ne: null },
          },
        },
        {
          $group: {
            _id: null,
            avgRating: { $avg: '$satisfaction.rating' },
            totalRatings: { $sum: 1 },
          },
        },
      ]),
      Ticket.find(baseMatch)
        .populate('customer', 'name email avatar')
        .populate('category', 'name color')
        .sort({ updatedAt: -1 })
        .limit(8)
        .lean(),
    ]);

    const statusMap = statusCounts.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    const total = Object.values(statusMap).reduce((sum, n) => sum + n, 0);
    const openTickets =
      (statusMap[TICKET_STATUS.OPEN] || 0) +
      (statusMap[TICKET_STATUS.REOPENED] || 0);
    const inProgressTickets = statusMap[TICKET_STATUS.IN_PROGRESS] || 0;
    const resolvedTickets =
      (statusMap[TICKET_STATUS.RESOLVED] || 0) +
      (statusMap[TICKET_STATUS.CLOSED] || 0);

    const avgRating = ratingAgg[0]?.avgRating
      ? Number(ratingAgg[0].avgRating.toFixed(1))
      : null;

    // Recent customer messages across this agent's assigned tickets
    const agentTicketIds = await Ticket.find(baseMatch).distinct('_id');
    const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
    fourteenDaysAgo.setHours(0, 0, 0, 0);

    const [
      recentCustomerMessages,
      recentActivities,
      firstResponseAgg,
      slaAgg,
      weeklyTrend,
      highPriorityTickets,
      approachingSlaTickets,
    ] = await Promise.all([
      agentTicketIds.length > 0
        ? Comment.find({
            ticket: { $in: agentTicketIds },
            isInternalNote: false,
            sender: { $ne: new mongoose.Types.ObjectId(agentId) },
          })
            .populate('ticket', 'ticketId subject')
            .populate('sender', 'name email role')
            .sort({ createdAt: -1 })
            .limit(6)
            .lean()
        : Promise.resolve([]),
      agentTicketIds.length > 0
        ? ActivityLog.find({ ticket: { $in: agentTicketIds } })
            .populate('ticket', 'ticketId subject')
            .populate('performedBy', 'name role')
            .sort({ createdAt: -1 })
            .limit(8)
            .lean()
        : Promise.resolve([]),
      Ticket.aggregate([
        { $match: { ...baseMatch, firstResponseAt: { $ne: null } } },
        {
          $project: {
            hours: {
              $divide: [
                { $subtract: ['$firstResponseAt', '$createdAt'] },
                1000 * 60 * 60,
              ],
            },
          },
        },
        { $group: { _id: null, avgHours: { $avg: '$hours' } } },
      ]),
      Ticket.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            breached: { $sum: { $cond: ['$slaBreached', 1, 0] } },
          },
        },
      ]),
      Ticket.aggregate([
        { $match: { ...baseMatch, createdAt: { $gte: fourteenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            assigned: { $sum: 1 },
            resolved: {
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
        { $sort: { _id: 1 } },
      ]),
      Ticket.find({
        ...baseMatch,
        priority: { $in: [TICKET_PRIORITY.URGENT, TICKET_PRIORITY.HIGH] },
        status: {
          $in: [
            TICKET_STATUS.OPEN,
            TICKET_STATUS.IN_PROGRESS,
            TICKET_STATUS.REOPENED,
            TICKET_STATUS.ESCALATED,
          ],
        },
      })
        .populate('customer', 'name email')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Ticket.find({
        ...baseMatch,
        dueDate: { $gte: now, $lte: next24h },
        status: {
          $in: [
            TICKET_STATUS.OPEN,
            TICKET_STATUS.IN_PROGRESS,
            TICKET_STATUS.REOPENED,
          ],
        },
      })
        .populate('customer', 'name email')
        .sort({ dueDate: 1 })
        .limit(5)
        .lean(),
    ]);

    const slaRow = slaAgg[0] || { total: 0, breached: 0 };
    const slaComplianceRate =
      slaRow.total > 0
        ? Math.round(((slaRow.total - slaRow.breached) / slaRow.total) * 100)
        : 100;
    const resolutionRate =
      total > 0 ? Math.round((resolvedTickets / total) * 100) : 0;

    const feedbackHistory = await Ticket.find({
      ...baseMatch,
      'satisfaction.rating': { $exists: true, $ne: null },
    })
      .populate('customer', 'name')
      .select('ticketId subject satisfaction updatedAt')
      .sort({ 'satisfaction.submittedAt': -1, updatedAt: -1 })
      .limit(8)
      .lean();

    return {
      stats: {
        total,
        openTickets,
        inProgressTickets,
        resolvedTickets,
        resolvedToday: resolvedTodayCount,
        overdueTickets: overdueCount,
        resolutionRate,
        slaComplianceRate,
        avgFirstResponseHours: firstResponseAgg[0]?.avgHours
          ? Number(firstResponseAgg[0].avgHours.toFixed(1))
          : 0,
        avgResolutionHours: avgResolutionAgg[0]?.avgHours
          ? Number(avgResolutionAgg[0].avgHours.toFixed(1))
          : 0,
        avgRating,
        totalRatings: ratingAgg[0]?.totalRatings || 0,
      },
      statusBreakdown: statusCounts.map((s) => ({
        name: s._id,
        count: s.count,
      })),
      priorityBreakdown: priorityCounts.map((p) => ({
        name: p._id,
        count: p.count,
      })),
      weeklyPerformance: weeklyTrend.map((d) => ({
        date: d._id.slice(5),
        assigned: d.assigned,
        resolved: d.resolved,
      })),
      recentTickets,
      highPriorityTickets,
      approachingSlaTickets,
      recentCustomerMessages,
      recentActivities,
      feedbackHistory: feedbackHistory.map((t) => ({
        _id: t._id,
        ticketId: t.ticketId,
        subject: t.subject,
        customerName: t.customer?.name || 'Customer',
        rating: t.satisfaction?.rating,
        feedback: t.satisfaction?.feedback || '',
        submittedAt: t.satisfaction?.submittedAt || t.updatedAt,
      })),
    };
  },

  /**
   * System-wide dashboard summary for Admin & Super Admin with date range filtering.
   * @param {string} range - '7d' | '30d' | '90d' | 'all'
   */
  async getAdminDashboard(range = '30d') {
    const baseMatch = { isDeleted: false };
    if (range !== 'all') {
      const days = range === '90d' ? 90 : range === '7d' ? 7 : 30;
      const since = new Date();
      since.setDate(since.getDate() - (days - 1));
      since.setHours(0, 0, 0, 0);
      baseMatch.createdAt = { $gte: since };
    }

    const now = new Date();
    const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const activeStatuses = [
      TICKET_STATUS.OPEN,
      TICKET_STATUS.IN_PROGRESS,
      TICKET_STATUS.ESCALATED,
      TICKET_STATUS.REOPENED,
    ];

    const [
      statusCounts,
      priorityCounts,
      sentimentCounts,
      unassignedCount,
      urgentOpenCount,
      overdueCount,
      totalCustomers,
      totalAgents,
      availableAgents,
      avgResolutionAgg,
      dailyTrend,
      agentPerformance,
      recentTickets,
      recentActivities,
      unassignedQueue,
      slaWarnings,
      agentDirectory,
    ] = await Promise.all([
      Ticket.aggregate([
        { $match: baseMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: baseMatch },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: baseMatch },
        { $group: { _id: '$sentiment', count: { $sum: 1 } } },
      ]),
      Ticket.countDocuments({
        ...baseMatch,
        assignedAgent: null,
        status: { $nin: [TICKET_STATUS.RESOLVED, TICKET_STATUS.CLOSED] },
      }),
      Ticket.countDocuments({
        ...baseMatch,
        priority: TICKET_PRIORITY.URGENT,
        status: { $nin: [TICKET_STATUS.RESOLVED, TICKET_STATUS.CLOSED] },
      }),
      Ticket.countDocuments({
        isDeleted: false,
        status: { $in: activeStatuses },
        $or: [
          { isSlaBreached: true },
          { dueDate: { $ne: null, $lt: now } },
        ],
      }),
      User.countDocuments({ role: ROLES.CUSTOMER, isActive: true }),
      User.countDocuments({
        role: ROLES.AGENT,
        isActive: true,
      }),
      User.countDocuments({
        role: ROLES.AGENT,
        isActive: true,
        agentAvailability: 'available',
      }),
      Ticket.aggregate([
        { $match: { ...baseMatch, resolvedAt: { $ne: null } } },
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
      Ticket.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            created: { $sum: 1 },
            resolved: {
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
        { $sort: { _id: 1 } },
      ]),
      Ticket.aggregate([
        { $match: { ...baseMatch, assignedAgent: { $ne: null } } },
        {
          $group: {
            _id: '$assignedAgent',
            total: { $sum: 1 },
            open: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      '$status',
                      [
                        TICKET_STATUS.OPEN,
                        TICKET_STATUS.IN_PROGRESS,
                        TICKET_STATUS.ESCALATED,
                        TICKET_STATUS.REOPENED,
                      ],
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            resolved: {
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
            avgResolutionHours: {
              $avg: {
                $cond: [
                  { $ne: ['$resolvedAt', null] },
                  {
                    $divide: [
                      { $subtract: ['$resolvedAt', '$createdAt'] },
                      1000 * 60 * 60,
                    ],
                  },
                  null,
                ],
              },
            },
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'agent',
          },
        },
        { $unwind: '$agent' },
        {
          $project: {
            _id: 1,
            name: '$agent.name',
            department: '$agent.department',
            availability: '$agent.agentAvailability',
            total: 1,
            open: 1,
            resolved: 1,
            avgResolutionHours: {
              $cond: [
                { $ne: ['$avgResolutionHours', null] },
                { $round: ['$avgResolutionHours', 1] },
                0,
              ],
            },
          },
        },
        { $sort: { resolved: -1 } },
        { $limit: 8 },
      ]),
      Ticket.find(baseMatch)
        .populate('customer', 'name email')
        .populate('assignedAgent', 'name email')
        .populate('category', 'name color')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      ActivityLog.find()
        .populate('performedBy', 'name role')
        .populate('ticket', 'ticketId subject')
        .sort({ createdAt: -1 })
        .limit(8)
        .lean(),
      Ticket.find({
        isDeleted: false,
        assignedAgent: null,
        status: { $in: activeStatuses },
      })
        .populate('customer', 'name')
        .select('ticketId subject priority status createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Ticket.find({
        isDeleted: false,
        status: { $in: activeStatuses },
        $or: [
          { isSlaBreached: true },
          { dueDate: { $ne: null, $lte: next24h } },
        ],
      })
        .populate('assignedAgent', 'name')
        .select('ticketId subject priority status dueDate isSlaBreached')
        .sort({ dueDate: 1 })
        .limit(5)
        .lean(),
      User.find({ role: ROLES.AGENT, isActive: true })
        .select('name department agentAvailability')
        .sort({ name: 1 })
        .limit(10)
        .lean(),
    ]);

    const statusMap = statusCounts.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});

    const totalTickets = Object.values(statusMap).reduce(
      (sum, n) => sum + n,
      0
    );
    const openTickets =
      (statusMap[TICKET_STATUS.OPEN] || 0) +
      (statusMap[TICKET_STATUS.REOPENED] || 0);
    const inProgressTickets = statusMap[TICKET_STATUS.IN_PROGRESS] || 0;
    const resolvedTickets = statusMap[TICKET_STATUS.RESOLVED] || 0;
    const closedTickets = statusMap[TICKET_STATUS.CLOSED] || 0;

    // Derive actionable insights strictly from calculated data
    const smartInsights = [];
    if (unassignedCount > 0) {
      smartInsights.push({
        id: 'unassigned',
        severity: unassignedCount >= 5 ? 'warning' : 'info',
        title: `${unassignedCount} ticket(s) awaiting assignment`,
        detail: 'Assign incoming tickets from the Unassigned Queue to prevent response delays.',
      });
    }
    if (overdueCount > 0 || slaWarnings.length > 0) {
      smartInsights.push({
        id: 'sla',
        severity: 'danger',
        title: `${overdueCount} overdue · ${slaWarnings.length} approaching SLA deadline`,
        detail: 'Prioritize tickets flagged in the SLA Warning Panel.',
      });
    }
    const highLoadAgents = agentPerformance.filter((a) => (a.open || 0) >= 5);
    if (highLoadAgents.length > 0) {
      smartInsights.push({
        id: 'workload',
        severity: 'warning',
        title: `${highLoadAgents.length} agent(s) carrying high active workload`,
        detail: `${highLoadAgents.map((a) => `${a.name} (${a.open})`).join(', ')}`,
      });
    }
    if (dailyTrend.length >= 4) {
      const mid = Math.floor(dailyTrend.length / 2);
      const firstHalf = dailyTrend.slice(0, mid).reduce((s, d) => s + d.created, 0);
      const secondHalf = dailyTrend.slice(mid).reduce((s, d) => s + d.created, 0);
      if (firstHalf > 0 && secondHalf > firstHalf) {
        const pctIncrease = Math.round(((secondHalf - firstHalf) / firstHalf) * 100);
        if (pctIncrease >= 15) {
          smartInsights.push({
            id: 'volume-spike',
            severity: 'info',
            title: `Ticket volume up ${pctIncrease}% in recent half of range`,
            detail: `${secondHalf} tickets created recently vs ${firstHalf} earlier in period.`,
          });
        }
      }
    }

    const activeByAgentId = new Map(
      agentPerformance.map((a) => [String(a._id), a.open || 0])
    );
    const agentAvailability = agentDirectory.map((ag) => ({
      _id: ag._id,
      name: ag.name,
      department: ag.department || 'General',
      availability: ag.agentAvailability || 'offline',
      activeTickets: activeByAgentId.get(String(ag._id)) || 0,
    }));

    return {
      range,
      stats: {
        totalTickets,
        openTickets,
        inProgressTickets,
        resolvedTickets,
        closedTickets,
        unassignedTickets: unassignedCount,
        overdueTickets: overdueCount,
        totalCustomers,
        totalAgents,
        activeAgents: availableAgents,
        avgResolutionHours: avgResolutionAgg[0]?.avgHours
          ? Number(avgResolutionAgg[0].avgHours.toFixed(1))
          : 0,
      },
      statusBreakdown: statusCounts.map((s) => ({
        name: s._id,
        value: s.count,
      })),
      priorityBreakdown: priorityCounts.map((p) => ({
        name: p._id,
        value: p.count,
      })),
      trends: dailyTrend.map((d) => ({
        date: d._id.slice(5),
        created: d.created,
        resolved: d.resolved,
      })),
      agentPerformance,
      aiInsights: {
        unassignedCount,
        urgentOpenCount,
        overdueCount,
        sentimentBreakdown: sentimentCounts.map((s) => ({
          sentiment: s._id || 'neutral',
          count: s.count,
        })),
      },
      smartInsights,
      unassignedQueue,
      slaWarnings,
      agentAvailability,
      recentTickets,
      recentActivities,
    };
  },

  /**
   * Detailed ticket analytics over a configurable date range (7d, 30d, 90d).
   */
  async getTicketAnalytics(range = '30d') {
    const days = range === '90d' ? 90 : range === '7d' ? 7 : 30;
    const since = new Date();
    since.setDate(since.getDate() - (days - 1));
    since.setHours(0, 0, 0, 0);

    const baseMatch = { isDeleted: false, createdAt: { $gte: since } };

    const [dailyCreated, statusDist, priorityDist, avgResolutionAgg] =
      await Promise.all([
        Ticket.aggregate([
          { $match: baseMatch },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              created: { $sum: 1 },
              resolved: {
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
          { $sort: { _id: 1 } },
        ]),
        Ticket.aggregate([
          { $match: baseMatch },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        Ticket.aggregate([
          { $match: baseMatch },
          { $group: { _id: '$priority', count: { $sum: 1 } } },
        ]),
        Ticket.aggregate([
          {
            $match: {
              ...baseMatch,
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
          {
            $group: {
              _id: null,
              avgHours: { $avg: '$hoursToResolve' },
            },
          },
        ]),
      ]);

    return {
      range,
      trends: dailyCreated.map((d) => ({
        date: d._id.slice(5),
        created: d.created,
        resolved: d.resolved,
      })),
      statusDistribution: statusDist.map((s) => ({
        name: s._id,
        value: s.count,
      })),
      priorityDistribution: priorityDist.map((p) => ({
        name: p._id,
        value: p.count,
      })),
      avgResolutionHours: avgResolutionAgg[0]?.avgHours
        ? Number(avgResolutionAgg[0].avgHours.toFixed(1))
        : 0,
    };
  },

  /**
   * Agent performance leaderboard.
   */
  async getAgentAnalytics() {
    const agents = await User.find({
      role: { $in: [ROLES.AGENT, ROLES.ADMIN] },
      isActive: true,
    }).select('name email department');

    const stats = await Ticket.aggregate([
      { $match: { isDeleted: false, assignedAgent: { $ne: null } } },
      {
        $group: {
          _id: '$assignedAgent',
          total: { $sum: 1 },
          resolved: {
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
          avgRating: { $avg: '$satisfaction.rating' },
        },
      },
    ]);

    const statsMap = stats.reduce((acc, s) => {
      acc[s._id.toString()] = s;
      return acc;
    }, {});

    return agents.map((ag) => {
      const s = statsMap[ag._id.toString()] || { total: 0, resolved: 0, avgRating: null };
      const resolutionRate =
        s.total > 0 ? Math.round((s.resolved / s.total) * 100) : 0;
      return {
        _id: ag._id,
        name: ag.name,
        email: ag.email,
        department: ag.department || 'Support',
        total: s.total,
        resolved: s.resolved,
        open: s.total - s.resolved,
        resolutionRate,
        avgRating: s.avgRating ? Number(s.avgRating.toFixed(1)) : null,
      };
    });
  },

  /**
   * Category distribution analytics.
   */
  async getCategoryAnalytics() {
    const agg = await Ticket.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'cat',
        },
      },
      {
        $project: {
          name: {
            $ifNull: [{ $arrayElemAt: ['$cat.name', 0] }, 'Uncategorized'],
          },
          count: 1,
        },
      },
      { $sort: { count: -1 } },
    ]);

    return agg;
  },

  /**
   * Comprehensive 8-dimension analytics suite for Admin Analytics & Reports.
   */
  async getAdvancedAnalytics(range = '30d') {
    const days = range === '90d' ? 90 : range === '7d' ? 7 : 30;
    const since = new Date();
    since.setDate(since.getDate() - (days - 1));
    since.setHours(0, 0, 0, 0);

    const now = new Date();
    const baseMatch = { isDeleted: false, createdAt: { $gte: since } };
    const activeStatuses = [
      TICKET_STATUS.OPEN,
      TICKET_STATUS.IN_PROGRESS,
      TICKET_STATUS.REOPENED,
      TICKET_STATUS.ESCALATED,
    ];

    const [
      statusCounts,
      priorityCounts,
      dailyTrend,
      resolutionAgg,
      resolutionByPriority,
      firstResponseAgg,
      csatSummary,
      csatDistribution,
      slaAgg,
      overdueByPriority,
      overdueTickets,
      agentPerf,
    ] = await Promise.all([
      Ticket.aggregate([
        { $match: baseMatch },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: baseMatch },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Ticket.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            created: { $sum: 1 },
            resolved: {
              $sum: {
                $cond: [
                  { $in: ['$status', [TICKET_STATUS.RESOLVED, TICKET_STATUS.CLOSED]] },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Ticket.aggregate([
        { $match: { ...baseMatch, resolvedAt: { $ne: null } } },
        {
          $project: {
            hours: {
              $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgHours: { $avg: '$hours' },
            minHours: { $min: '$hours' },
            maxHours: { $max: '$hours' },
          },
        },
      ]),
      Ticket.aggregate([
        { $match: { ...baseMatch, resolvedAt: { $ne: null } } },
        {
          $project: {
            priority: 1,
            hours: {
              $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
            },
          },
        },
        {
          $group: {
            _id: '$priority',
            avgHours: { $avg: '$hours' },
            count: { $sum: 1 },
          },
        },
      ]),
      Ticket.aggregate([
        { $match: { ...baseMatch, firstResponseAt: { $ne: null } } },
        {
          $project: {
            hours: {
              $divide: [{ $subtract: ['$firstResponseAt', '$createdAt'] }, 1000 * 60 * 60],
            },
          },
        },
        { $group: { _id: null, avgHours: { $avg: '$hours' } } },
      ]),
      Ticket.aggregate([
        { $match: { isDeleted: false, 'satisfaction.rating': { $ne: null } } },
        {
          $group: {
            _id: null,
            avgRating: { $avg: '$satisfaction.rating' },
            totalRated: { $sum: 1 },
          },
        },
      ]),
      Ticket.aggregate([
        { $match: { isDeleted: false, 'satisfaction.rating': { $ne: null } } },
        { $group: { _id: '$satisfaction.rating', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Ticket.aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            breached: { $sum: { $cond: ['$slaBreached', 1, 0] } },
            firstResponseMet: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ['$firstResponseAt', null] },
                      {
                        $or: [
                          { $eq: ['$slaFirstResponseDue', null] },
                          { $lte: ['$firstResponseAt', '$slaFirstResponseDue'] },
                        ],
                      },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            firstResponseBreached: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ['$slaFirstResponseDue', null] },
                      {
                        $or: [
                          { $gt: ['$firstResponseAt', '$slaFirstResponseDue'] },
                          {
                            $and: [
                              { $eq: ['$firstResponseAt', null] },
                              { $lt: ['$slaFirstResponseDue', now] },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
      Ticket.aggregate([
        {
          $match: {
            isDeleted: false,
            dueDate: { $lt: now },
            status: { $in: activeStatuses },
          },
        },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      Ticket.find({
        isDeleted: false,
        dueDate: { $lt: now },
        status: { $in: activeStatuses },
      })
        .populate('customer', 'name email')
        .populate('assignedAgent', 'name email')
        .sort({ dueDate: 1 })
        .limit(10)
        .select('ticketId subject priority status dueDate customer assignedAgent createdAt')
        .lean(),
      this.getAgentAnalytics(),
    ]);

    const statusMap = statusCounts.reduce((acc, s) => {
      acc[s._id] = s.count;
      return acc;
    }, {});
    const total = Object.values(statusMap).reduce((sum, n) => sum + n, 0);
    const resolved =
      (statusMap[TICKET_STATUS.RESOLVED] || 0) +
      (statusMap[TICKET_STATUS.CLOSED] || 0);

    const slaRow = slaAgg[0] || {
      total: 0,
      breached: 0,
      firstResponseMet: 0,
      firstResponseBreached: 0,
    };
    const slaComplianceRate =
      slaRow.total > 0
        ? Math.round(((slaRow.total - slaRow.breached) / slaRow.total) * 100)
        : 100;

    return {
      range,
      totalAnalytics: {
        total,
        open: statusMap[TICKET_STATUS.OPEN] || 0,
        inProgress: statusMap[TICKET_STATUS.IN_PROGRESS] || 0,
        escalated: statusMap[TICKET_STATUS.ESCALATED] || 0,
        resolved: statusMap[TICKET_STATUS.RESOLVED] || 0,
        closed: statusMap[TICKET_STATUS.CLOSED] || 0,
        reopened: statusMap[TICKET_STATUS.REOPENED] || 0,
        resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
      },
      trends: dailyTrend.map((d) => ({
        date: d._id.slice(5),
        created: d.created,
        resolved: d.resolved,
      })),
      resolutionTime: {
        avgHours: resolutionAgg[0]?.avgHours
          ? Number(resolutionAgg[0].avgHours.toFixed(1))
          : 0,
        minHours: resolutionAgg[0]?.minHours
          ? Number(resolutionAgg[0].minHours.toFixed(1))
          : 0,
        maxHours: resolutionAgg[0]?.maxHours
          ? Number(resolutionAgg[0].maxHours.toFixed(1))
          : 0,
        avgFirstResponseHours: firstResponseAgg[0]?.avgHours
          ? Number(firstResponseAgg[0].avgHours.toFixed(1))
          : 0,
        byPriority: resolutionByPriority.map((r) => ({
          priority: r._id,
          avgHours: Number(r.avgHours.toFixed(1)),
          count: r.count,
        })),
      },
      agentPerformance: agentPerf,
      customerSatisfaction: {
        avgRating: csatSummary[0]?.avgRating
          ? Number(csatSummary[0].avgRating.toFixed(2))
          : 0,
        totalRated: csatSummary[0]?.totalRated || 0,
        distribution: [1, 2, 3, 4, 5].map((star) => ({
          rating: `${star} ★`,
          count: csatDistribution.find((d) => d._id === star)?.count || 0,
        })),
      },
      priorityDistribution: priorityCounts.map((p) => ({
        name: p._id,
        value: p.count,
      })),
      slaPerformance: {
        totalEvaluated: slaRow.total,
        complianceRate: slaComplianceRate,
        breachedCount: slaRow.breached,
        metCount: Math.max(0, slaRow.total - slaRow.breached),
        firstResponseMet: slaRow.firstResponseMet,
        firstResponseBreached: slaRow.firstResponseBreached,
      },
      overdueAnalytics: {
        totalOverdue: overdueByPriority.reduce((sum, p) => sum + p.count, 0),
        byPriority: overdueByPriority.map((p) => ({
          name: p._id,
          value: p.count,
        })),
        tickets: overdueTickets,
      },
    };
  },
};

module.exports = analyticsService;
