const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const { ROLES } = require('../utils/constants');

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/logs', webhookController.getAllLogs);
router.post('/logs/:logId/retry', webhookController.retryLog);
router.post('/verify-signature', webhookController.verifySignature);

router
  .route('/')
  .get(webhookController.getWebhooks)
  .post(webhookController.createWebhook);

router
  .route('/:id')
  .put(webhookController.updateWebhook)
  .delete(webhookController.deleteWebhook);

router.get('/:id/logs', webhookController.getLogs);
router.post('/:id/test', webhookController.testWebhook);

module.exports = router;
