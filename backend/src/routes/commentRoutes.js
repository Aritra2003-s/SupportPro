/**
 * Comment Routes
 * Maps /api/v1/comments/:id endpoints for editing/deleting individual comments.
 */

const express = require('express');
const router = express.Router();

const commentController = require('../controllers/commentController');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { ROLES } = require('../utils/constants');
const { updateCommentSchema } = require('../validators/ticketValidator');

router.use(authenticate);

router.get(
  '/internal-notes',
  authorize(ROLES.AGENT, ROLES.ADMIN),
  commentController.getInternalNotes
);

router
  .route('/:id')
  .put(validate(updateCommentSchema), commentController.updateComment)
  .delete(commentController.deleteComment);

module.exports = router;
