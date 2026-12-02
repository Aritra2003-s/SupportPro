/**
 * Activity Logs Routes
 * Admin-only paginated audit trail for ticket, user, and security events.
 */

const express = require('express');
const router = express.Router();
const ActivityLog = require('../models/ActivityLog');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { ROLES } = require('../utils/constants');

router.use(authenticate, authorize(ROLES.ADMIN));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const { search = '', action = '' } = req.query;

    const filter = {};
    if (action && action !== 'all') {
      filter.action = action;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ description: regex }, { action: regex }];
    }

    const [logs, total, actions] = await Promise.all([
      ActivityLog.find(filter)
        .populate('performedBy', 'name email role')
        .populate('ticket', 'ticketId subject')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ActivityLog.countDocuments(filter),
      ActivityLog.distinct('action'),
    ]);

    return ApiResponse.success(
      res,
      {
        logs,
        actions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
      'Activity logs retrieved'
    );
  })
);

module.exports = router;
