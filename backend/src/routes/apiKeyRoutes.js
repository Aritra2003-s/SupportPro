const express = require('express');
const router = express.Router();
const apiKeyController = require('../controllers/apiKeyController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const { ROLES } = require('../utils/constants');

router.use(authenticate, authorize(ROLES.ADMIN));

router
  .route('/')
  .get(apiKeyController.getApiKeys)
  .post(apiKeyController.createApiKey);

router.patch('/:id/toggle', apiKeyController.toggleApiKey);
router.delete('/:id', apiKeyController.deleteApiKey);

module.exports = router;
