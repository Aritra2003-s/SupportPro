/**
 * Ticket Routes
 * Maps /api/v1/tickets & /api/tickets endpoints (plus nested comments, activity & bulk ops).
 */

const express = require('express');
const router = express.Router();

const ticketController = require('../controllers/ticketController');
const commentController = require('../controllers/commentController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { ROLES } = require('../utils/constants');
const {
  createTicketSchema,
  updateTicketSchema,
  updateStatusSchema,
  assignTicketSchema,
  updatePrioritySchema,
  satisfactionSchema,
  createCommentSchema,
  bulkStatusSchema,
  bulkAssignSchema,
} = require('../validators/ticketValidator');

router.use(authenticate);

// Bulk operations (defined before /:id)
router.patch(
  '/bulk/status',
  authorize(ROLES.ADMIN, ROLES.AGENT),
  validate(bulkStatusSchema),
  ticketController.bulkUpdateStatus
);

router.patch(
  '/bulk/assign',
  authorize(ROLES.ADMIN),
  validate(bulkAssignSchema),
  ticketController.bulkAssignTickets
);

router
  .route('/')
  .get(ticketController.getTickets)
  .post(validate(createTicketSchema), ticketController.createTicket);

router
  .route('/:id')
  .get(ticketController.getTicketById)
  .put(
    authorize(ROLES.ADMIN, ROLES.AGENT),
    validate(updateTicketSchema),
    ticketController.updateTicket
  )
  .patch(
    authorize(ROLES.ADMIN, ROLES.AGENT),
    validate(updateTicketSchema),
    ticketController.updateTicket
  )
  .delete(
    authorize(ROLES.ADMIN),
    ticketController.deleteTicket
  );

router.get('/:id/activity', ticketController.getTicketActivity);

router.patch(
  '/:id/status',
  authorize(ROLES.ADMIN, ROLES.AGENT),
  validate(updateStatusSchema),
  ticketController.updateStatus
);

router.patch(
  '/:id/assign',
  authorize(ROLES.ADMIN),
  validate(assignTicketSchema),
  ticketController.assignTicket
);

router.patch(
  '/:id/priority',
  authorize(ROLES.ADMIN, ROLES.AGENT),
  validate(updatePrioritySchema),
  ticketController.updatePriority
);

router.post(
  '/:id/satisfaction',
  authorize(ROLES.CUSTOMER),
  validate(satisfactionSchema),
  ticketController.submitSatisfaction
);

router.patch('/:id/reopen', ticketController.reopenTicket);
router.patch('/:id/close', ticketController.closeTicket);
router.patch(
  '/:id/escalate',
  authorize(ROLES.ADMIN, ROLES.AGENT),
  ticketController.escalateTicket
);

// Nested comment routes
router
  .route('/:ticketId/comments')
  .get(commentController.getCommentsByTicket)
  .post(validate(createCommentSchema), commentController.addComment);

module.exports = router;
