/**
 * Analytics Routes
 * Maps /api/v1/analytics endpoints with RBAC protection.
 */

const express = require('express');
const router = express.Router();

const analyticsController = require('../controllers/analyticsController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

router.get(
  '/customer/me',
  authorize(ROLES.CUSTOMER, ROLES.ADMIN),
  analyticsController.getCustomerDashboard
);
router.get(
  '/customer',
  authorize(ROLES.CUSTOMER, ROLES.ADMIN),
  analyticsController.getCustomerDashboard
);

router.get(
  '/agent/me',
  authorize(ROLES.AGENT, ROLES.ADMIN),
  analyticsController.getAgentDashboard
);
router.get(
  '/agent',
  authorize(ROLES.AGENT, ROLES.ADMIN),
  analyticsController.getAgentDashboard
);

router.get(
  '/dashboard',
  authorize(ROLES.ADMIN),
  analyticsController.getAdminDashboard
);
router.get(
  '/admin',
  authorize(ROLES.ADMIN),
  analyticsController.getAdminDashboard
);

router.get(
  '/tickets',
  authorize(ROLES.ADMIN),
  analyticsController.getTicketAnalytics
);

router.get(
  '/agents',
  authorize(ROLES.ADMIN),
  analyticsController.getAgentAnalytics
);

router.get(
  '/categories',
  authorize(ROLES.ADMIN),
  analyticsController.getCategoryAnalytics
);

router.get(
  '/advanced',
  authorize(ROLES.ADMIN),
  analyticsController.getAdvancedAnalytics
);

module.exports = router;
