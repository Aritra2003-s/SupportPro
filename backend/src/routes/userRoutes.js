/**
 * User & Customer Routes
 * Provides agent/customer listing, customer CRUD, and status management.
 */

const express = require('express');
const router = express.Router();

const userController = require('../controllers/userController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const {
  createCustomerSchema,
  updateCustomerSchema,
  createAgentSchema,
  updateAgentSchema,
  availabilitySchema,
} = require('../validators/userValidator');
const { ROLES } = require('../utils/constants');

router.use(authenticate);

// Agent Management endpoints
router
  .route('/agents')
  .get(
    authorize(ROLES.ADMIN, ROLES.AGENT),
    userController.listAgents
  )
  .post(
    authorize(ROLES.ADMIN),
    validate(createAgentSchema),
    userController.createAgent
  );

router
  .route('/agents/:id')
  .get(
    authorize(ROLES.ADMIN, ROLES.AGENT),
    userController.getAgentDetails
  )
  .patch(
    authorize(ROLES.ADMIN),
    validate(updateAgentSchema),
    userController.updateAgent
  );

router.patch(
  '/agents/:id/availability',
  authorize(ROLES.ADMIN, ROLES.AGENT),
  validate(availabilitySchema),
  userController.updateAgentAvailability
);

// Customer Management endpoints
router
  .route('/customers')
  .get(
    authorize(ROLES.ADMIN, ROLES.AGENT),
    userController.listCustomers
  )
  .post(
    authorize(ROLES.ADMIN),
    validate(createCustomerSchema),
    userController.createCustomer
  );

router
  .route('/customers/:id')
  .get(
    authorize(ROLES.ADMIN, ROLES.AGENT),
    userController.getCustomerDetails
  )
  .put(
    authorize(ROLES.ADMIN),
    validate(updateCustomerSchema),
    userController.updateCustomer
  )
  .patch(
    authorize(ROLES.ADMIN),
    validate(updateCustomerSchema),
    userController.updateCustomer
  )
  .delete(
    authorize(ROLES.ADMIN),
    userController.deleteCustomer
  );

router
  .route('/')
  .get(authorize(ROLES.ADMIN), userController.listUsers)
  .post(authorize(ROLES.ADMIN), userController.createUser);

router.patch(
  '/:id/status',
  authorize(ROLES.ADMIN),
  userController.toggleStatus
);

module.exports = router;
