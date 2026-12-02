/**
 * API v1 Route Aggregator
 * Mounts all feature route modules under /api/v1.
 */

const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const ticketRoutes = require('./ticketRoutes');
const commentRoutes = require('./commentRoutes');
const categoryRoutes = require('./categoryRoutes');
const uploadRoutes = require('./uploadRoutes');
const userRoutes = require('./userRoutes');
const analyticsRoutes = require('./analyticsRoutes');
const notificationRoutes = require('./notificationRoutes');
const aiRoutes = require('./aiRoutes');
const workflowRoutes = require('./workflowRoutes');
const webhookRoutes = require('./webhookRoutes');
const cannedResponseRoutes = require('./cannedResponseRoutes');
const settingsRoutes = require('./settingsRoutes');
const knowledgeRoutes = require('./knowledgeRoutes');
const reportRoutes = require('./reportRoutes');
const apiKeyRoutes = require('./apiKeyRoutes');
const activityLogRoutes = require('./activityLogRoutes');
const contactRoutes = require('./contactRoutes');

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SupportPro API v1 is running',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/tickets', ticketRoutes);
router.use('/comments', commentRoutes);
router.use('/categories', categoryRoutes);
router.use('/upload', uploadRoutes);
router.use('/users', userRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/notifications', notificationRoutes);
router.use('/ai', aiRoutes);
router.use('/workflows', workflowRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/canned-responses', cannedResponseRoutes);
router.use('/settings', settingsRoutes);
router.use('/knowledge-articles', knowledgeRoutes);
router.use('/knowledge-base', knowledgeRoutes);
router.use('/reports', reportRoutes);
router.use('/api-keys', apiKeyRoutes);
router.use('/activity-logs', activityLogRoutes);
router.use('/contact', contactRoutes);

module.exports = router;
