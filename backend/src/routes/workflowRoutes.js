const express = require('express');
const router = express.Router();
const workflowController = require('../controllers/workflowController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const { ROLES } = require('../utils/constants');

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/logs', workflowController.getWorkflowLogs);

router
  .route('/')
  .get(workflowController.getWorkflows)
  .post(workflowController.createWorkflow);

router
  .route('/:id')
  .put(workflowController.updateWorkflow)
  .delete(workflowController.deleteWorkflow);

router.patch('/:id/toggle', workflowController.toggleWorkflow);

module.exports = router;
