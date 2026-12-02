const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const { ROLES } = require('../utils/constants');

router.use(authenticate, authorize(ROLES.ADMIN));

router
  .route('/')
  .get(settingsController.getSettings)
  .put(settingsController.updateSettings);

router.put('/sla', settingsController.upsertSlaPolicy);
router.post('/sla/check', settingsController.triggerSlaCheck);
router.get('/integrations', settingsController.getIntegrationsStatus);
router.get('/sessions', settingsController.getActiveSessions);
router.delete('/sessions/:id', settingsController.revokeSession);

module.exports = router;
