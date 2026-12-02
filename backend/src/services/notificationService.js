/**
 * Notification Service
 * Persists notifications and pushes real-time alerts via Socket.IO.
 */

const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { emitToRoom } = require('../config/socket');

const notificationService = {
  /**
   * Create a notification in MongoDB and emit it to the target user's room.
   */
  async createAndEmit({
    userId,
    type,
    title,
    message,
    reference = null,
    refModel = 'Ticket',
  }) {
    if (!userId) return null;

    const notification = await Notification.create({
      user: userId,
      type,
      title,
      message,
      reference,
      refModel,
    });

    emitToRoom(`user:${userId}`, 'notification:new', notification);
    return notification;
  },

  /**
   * Notify multiple users at once (e.g., all Super Admins).
   */
  async notifyMany(userIds, payload) {
    const uniqueIds = [...new Set(userIds.map((id) => id.toString()))];
    await Promise.all(
      uniqueIds.map((userId) => this.createAndEmit({ userId, ...payload }))
    );
  },

  /**
   * Get paginated notifications + unread count for a user.
   */
  async getUserNotifications(userId, { limit = 20 } = {}) {
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: userId })
        .sort({ createdAt: -1 })
        .limit(limitNum),
      Notification.countDocuments({ user: userId, isRead: false }),
    ]);

    return { notifications, unreadCount };
  },

  /**
   * Mark a single notification as read.
   */
  async markAsRead(notificationId, userId) {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, user: userId },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      throw ApiError.notFound('Notification not found.');
    }

    emitToRoom(`user:${userId}`, 'notification:read', {
      notificationId: notification._id,
    });

    return notification;
  },

  /**
   * Mark all notifications as read for a user.
   */
  async markAllAsRead(userId) {
    await Notification.updateMany(
      { user: userId, isRead: false },
      { $set: { isRead: true } }
    );

    emitToRoom(`user:${userId}`, 'notification:read', { all: true });
  },

  /**
   * Delete a notification owned by the user.
   */
  async deleteNotification(notificationId, userId) {
    const notification = await Notification.findOneAndDelete({
      _id: notificationId,
      user: userId,
    });

    if (!notification) {
      throw ApiError.notFound('Notification not found.');
    }
  },
};

module.exports = notificationService;
