const express = require('express');
const router = express.Router();
const cannedResponseController = require('../controllers/cannedResponseController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const { ROLES } = require('../utils/constants');

router.use(authenticate, authorize(ROLES.AGENT, ROLES.ADMIN));

router
  .route('/')
  .get(cannedResponseController.getAll)
  .post(cannedResponseController.create);

router
  .route('/:id')
  .put(cannedResponseController.update)
  .delete(cannedResponseController.remove);

module.exports = router;
