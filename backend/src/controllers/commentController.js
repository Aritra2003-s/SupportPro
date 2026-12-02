/**
 * Comment Controller
 * Thin HTTP handlers for ticket comments and internal notes.
 */

const commentService = require('../services/commentService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const getCommentsByTicket = asyncHandler(async (req, res) => {
  const comments = await commentService.getCommentsByTicket(
    req.params.ticketId,
    req.user
  );
  return ApiResponse.success(res, { comments }, 'Comments retrieved');
});

const addComment = asyncHandler(async (req, res) => {
  const comment = await commentService.addComment(
    req.params.ticketId,
    req.body,
    req.user
  );
  return ApiResponse.created(res, { comment }, 'Comment added successfully');
});

const updateComment = asyncHandler(async (req, res) => {
  const comment = await commentService.updateComment(
    req.params.id,
    req.body.body,
    req.user
  );
  return ApiResponse.success(res, { comment }, 'Comment updated successfully');
});

const deleteComment = asyncHandler(async (req, res) => {
  await commentService.deleteComment(req.params.id, req.user);
  return ApiResponse.success(res, null, 'Comment deleted successfully');
});

const getInternalNotes = asyncHandler(async (req, res) => {
  const notes = await commentService.getInternalNotes(req.user);
  return ApiResponse.success(res, { notes }, 'Internal notes retrieved');
});

module.exports = {
  getCommentsByTicket,
  addComment,
  updateComment,
  deleteComment,
  getInternalNotes,
};
