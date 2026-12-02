/**
 * Analytics Controller
 * HTTP handlers for role-based dashboards and detailed analytics reports.
 */

const analyticsService = require('../services/analyticsService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const getCustomerDashboard = asyncHandler(async (req, res) => {
  const data = await analyticsService.getCustomerDashboard(req.user._id);
  return ApiResponse.success(res, data, 'Customer dashboard retrieved');
});

const getAgentDashboard = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAgentDashboard(
    req.user._id,
    req.query.range
  );
  return ApiResponse.success(res, data, 'Agent dashboard retrieved');
});

const getAdminDashboard = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAdminDashboard(req.query.range);
  return ApiResponse.success(res, data, 'Admin dashboard retrieved');
});

const getTicketAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getTicketAnalytics(req.query.range);
  return ApiResponse.success(res, data, 'Ticket analytics retrieved');
});

const getAgentAnalytics = asyncHandler(async (req, res) => {
  const agents = await analyticsService.getAgentAnalytics();
  return ApiResponse.success(res, { agents }, 'Agent analytics retrieved');
});

const getCategoryAnalytics = asyncHandler(async (req, res) => {
  const categories = await analyticsService.getCategoryAnalytics();
  return ApiResponse.success(
    res,
    { categories },
    'Category analytics retrieved'
  );
});

const getAdvancedAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getAdvancedAnalytics(req.query.range);
  return ApiResponse.success(res, data, 'Advanced analytics retrieved');
});

module.exports = {
  getCustomerDashboard,
  getAgentDashboard,
  getAdminDashboard,
  getTicketAnalytics,
  getAgentAnalytics,
  getCategoryAnalytics,
  getAdvancedAnalytics,
};
