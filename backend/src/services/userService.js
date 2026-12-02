/**
 * User & Customer Management Service
 * Handles listing agents/customers with pagination & aggregation,
 * CRUD for customers, and blocking/unblocking accounts.
 */

const mongoose = require('mongoose');
const User = require('../models/User');
const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const ApiError = require('../utils/ApiError');
const { ROLES, TICKET_STATUS } = require('../utils/constants');

const userService = {
  async listUsers({ role, search } = {}) {
    const filter = { isDeleted: { $ne: true } };
    if (role) filter.role = role;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { department: regex }];
    }

    return User.find(filter).sort({ createdAt: -1 });
  },

  /**
   * Server-side paginated customer list with search, status filter, and ticket counts.
   */
  async listCustomers({
    page = 1,
    limit = 10,
    search = '',
    status = 'all',
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = {}, requestingUser = null) {
    const filter = {
      role: ROLES.CUSTOMER,
      isDeleted: { $ne: true },
    };

    if (requestingUser?.role === ROLES.AGENT) {
      const assignedCustomerIds = await Ticket.distinct('customer', {
        assignedAgent: requestingUser._id,
        isDeleted: false,
      });
      filter._id = { $in: assignedCustomerIds };
    }

    if (status === 'active') filter.isActive = true;
    if (status === 'blocked') filter.isActive = false;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const allowedSort = ['createdAt', 'name', 'email'];
    const safeSortBy = allowedSort.includes(sortBy) ? sortBy : 'createdAt';
    const sortOptions = { [safeSortBy]: sortOrder === 'asc' ? 1 : -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [customers, total] = await Promise.all([
      User.find(filter)
        .select('name email phone avatar isActive isVerified createdAt updatedAt')
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(filter),
    ]);

    // Aggregate ticket counts for this page of customers
    const customerIds = customers.map((c) => c._id);
    const ticketCounts =
      customerIds.length > 0
        ? await Ticket.aggregate([
            {
              $match: {
                customer: { $in: customerIds },
                isDeleted: false,
              },
            },
            {
              $group: {
                _id: '$customer',
                totalTickets: { $sum: 1 },
                openTickets: {
                  $sum: {
                    $cond: [
                      {
                        $in: [
                          '$status',
                          [
                            TICKET_STATUS.OPEN,
                            TICKET_STATUS.IN_PROGRESS,
                            TICKET_STATUS.REOPENED,
                          ],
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

    const countMap = ticketCounts.reduce((acc, item) => {
      acc[item._id.toString()] = item;
      return acc;
    }, {});

    const enriched = customers.map((c) => ({
      ...c,
      totalTickets: countMap[c._id.toString()]?.totalTickets || 0,
      openTickets: countMap[c._id.toString()]?.openTickets || 0,
    }));

    return {
      customers: enriched,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    };
  },

  /**
   * Get single customer details + MongoDB aggregated ticket statistics,
   * recent ticket history, and recent activities.
   */
  async getCustomerDetails(customerId, requestingUser = null) {
    const customer = await User.findOne({
      _id: customerId,
      role: ROLES.CUSTOMER,
      isDeleted: { $ne: true },
    }).select('name email phone avatar isActive isVerified lastLogin createdAt updatedAt');

    if (!customer) {
      throw ApiError.notFound('Customer not found.');
    }

    const custObjectId = new mongoose.Types.ObjectId(customerId);
    const ticketMatch = { customer: custObjectId, isDeleted: false };
    if (requestingUser?.role === ROLES.AGENT) {
      ticketMatch.assignedAgent = new mongoose.Types.ObjectId(requestingUser._id);
    }

    const [statsAgg, recentTickets] = await Promise.all([
      Ticket.aggregate([
        { $match: ticketMatch },
        {
          $group: {
            _id: null,
            totalTickets: { $sum: 1 },
            openTickets: {
              $sum: {
                $cond: [
                  {
                    $in: [
                      '$status',
                      [
                        TICKET_STATUS.OPEN,
                        TICKET_STATUS.IN_PROGRESS,
                        TICKET_STATUS.REOPENED,
                      ],
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            resolvedTickets: {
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
      ]),
      Ticket.find(ticketMatch)
        .populate('category', 'name color')
        .populate('assignedAgent', 'name email')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const ticketIds = recentTickets.map((t) => t._id);
    const [recentActivities, recentComments] = await Promise.all([
      ticketIds.length > 0
        ? ActivityLog.find(
            requestingUser?.role === ROLES.AGENT
              ? { ticket: { $in: ticketIds } }
              : {
                  $or: [
                    { ticket: { $in: ticketIds } },
                    { performedBy: custObjectId },
                  ],
                }
          )
            .populate('performedBy', 'name role')
            .sort({ createdAt: -1 })
            .limit(12)
            .lean()
        : Promise.resolve([]),
      ticketIds.length > 0
        ? Comment.find({ ticket: { $in: ticketIds } })
            .populate('author', 'name role')
            .populate('ticket', 'ticketId subject')
            .sort({ createdAt: -1 })
            .limit(15)
            .lean()
        : Promise.resolve([]),
    ]);

    const feedbackHistory = recentTickets
      .filter((t) => t.satisfaction && t.satisfaction.rating)
      .map((t) => ({
        _id: t._id,
        ticketId: t.ticketId,
        subject: t.subject,
        rating: t.satisfaction.rating,
        feedback: t.satisfaction.feedback || '',
        submittedAt: t.satisfaction.submittedAt || t.updatedAt,
      }));

    const stats = statsAgg[0] || {
      totalTickets: 0,
      openTickets: 0,
      resolvedTickets: 0,
    };

    return {
      customer,
      stats: {
        totalTickets: stats.totalTickets,
        openTickets: stats.openTickets,
        resolvedTickets: stats.resolvedTickets,
      },
      recentTickets,
      recentActivities,
      recentComments,
      feedbackHistory,
    };
  },

  async createCustomer(data) {
    const normalizedEmail = data.email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw ApiError.badRequest('A user with this email already exists.');
    }

    const customer = await User.create({
      name: data.name,
      email: normalizedEmail,
      password: data.password,
      phone: data.phone || null,
      role: ROLES.CUSTOMER,
      isActive: data.isActive !== undefined ? data.isActive : true,
      isVerified: data.isVerified !== undefined ? data.isVerified : true,
    });

    const obj = customer.toObject();
    delete obj.passwordHash;
    return obj;
  },

  async updateCustomer(customerId, data) {
    const customer = await User.findOne({
      _id: customerId,
      role: ROLES.CUSTOMER,
      isDeleted: { $ne: true },
    });
    if (!customer) {
      throw ApiError.notFound('Customer not found.');
    }

    if (data.email && data.email.toLowerCase().trim() !== customer.email) {
      const normalized = data.email.toLowerCase().trim();
      const duplicate = await User.findOne({
        email: normalized,
        _id: { $ne: customerId },
      });
      if (duplicate) {
        throw ApiError.badRequest('Another account already uses this email.');
      }
      customer.email = normalized;
    }

    if (data.name !== undefined) customer.name = data.name;
    if (data.phone !== undefined) customer.phone = data.phone || null;
    if (data.isVerified !== undefined) customer.isVerified = data.isVerified;
    if (data.isActive !== undefined) customer.isActive = data.isActive;

    await customer.save();
    return customer;
  },

  async deleteCustomer(customerId) {
    const customer = await User.findOne({
      _id: customerId,
      role: ROLES.CUSTOMER,
      isDeleted: { $ne: true },
    });
    if (!customer) {
      throw ApiError.notFound('Customer not found.');
    }

    customer.isDeleted = true;
    customer.isActive = false;
    await customer.save({ validateBeforeSave: false });
  },

  async createUser(data) {
    const existing = await User.findOne({ email: data.email.toLowerCase() });
    if (existing) {
      throw ApiError.badRequest('A user with this email already exists.');
    }

    const user = await User.create({
      name: data.name,
      email: data.email,
      password: data.password,
      role: data.role || ROLES.AGENT,
      department: data.department || 'Support',
      phone: data.phone || '',
      isActive: true,
      isVerified: true,
    });

    const obj = user.toObject();
    delete obj.passwordHash;
    return obj;
  },

  async toggleUserStatus(userId, currentAdminId) {
    if (userId.toString() === currentAdminId.toString()) {
      throw ApiError.badRequest('You cannot deactivate your own account.');
    }

    const user = await User.findOne({
      _id: userId,
      isDeleted: { $ne: true },
    });
    if (!user) throw ApiError.notFound('User not found.');

    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });
    return user;
  },
};

module.exports = userService;
