/**
 * Notification Controller
 * HTTP handlers for user notifications.
 */

const notificationService = require('../services/notificationService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const getNotifications = asyncHandler(async (req, res) => {
  const data = await notificationService.getUserNotifications(
    req.user._id,
    req.query
  );
  return ApiResponse.success(res, data, 'Notifications retrieved');
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markAsRead(
    req.params.id,
    req.user._id
  );
  return ApiResponse.success(
    res,
    { notification },
    'Notification marked as read'
  );
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await notificationService.markAllAsRead(req.user._id);
  return ApiResponse.success(res, null, 'All notifications marked as read');
});

const deleteNotification = asyncHandler(async (req, res) => {
  await notificationService.deleteNotification(req.params.id, req.user._id);
  return ApiResponse.success(res, null, 'Notification deleted');
});

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
