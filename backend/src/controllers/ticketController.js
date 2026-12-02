/**
 * Ticket Controller
 * Thin HTTP handlers delegating ticket operations to ticketService.
 */

const ticketService = require('../services/ticketService');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const getTickets = asyncHandler(async (req, res) => {
  const { tickets, meta } = await ticketService.getTickets(
    req.query,
    req.user
  );
  return ApiResponse.paginated(res, { tickets }, meta, 'Tickets retrieved');
});

const getTicketById = asyncHandler(async (req, res) => {
  const { ticket, activities } = await ticketService.getTicketById(
    req.params.id,
    req.user
  );
  return ApiResponse.success(
    res,
    { ticket, activities },
    'Ticket retrieved'
  );
});

const createTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.createTicket(req.body, req.user);
  return ApiResponse.created(res, { ticket }, 'Ticket created successfully');
});

const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updateTicket(
    req.params.id,
    req.body,
    req.user
  );
  return ApiResponse.success(res, { ticket }, 'Ticket updated successfully');
});

const updateStatus = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updateStatus(
    req.params.id,
    req.body.status,
    req.user
  );
  return ApiResponse.success(res, { ticket }, 'Ticket status updated');
});

const assignTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.assignTicket(
    req.params.id,
    req.body.assignedAgent,
    req.user
  );
  return ApiResponse.success(res, { ticket }, 'Ticket assignment updated');
});

const updatePriority = asyncHandler(async (req, res) => {
  const ticket = await ticketService.updatePriority(
    req.params.id,
    req.body.priority,
    req.user
  );
  return ApiResponse.success(res, { ticket }, 'Ticket priority updated');
});

const deleteTicket = asyncHandler(async (req, res) => {
  await ticketService.deleteTicket(req.params.id, req.user);
  return ApiResponse.success(res, null, 'Ticket deleted successfully');
});

const submitSatisfaction = asyncHandler(async (req, res) => {
  const ticket = await ticketService.submitSatisfaction(
    req.params.id,
    req.body,
    req.user
  );
  return ApiResponse.success(
    res,
    { ticket },
    'Thank you for your feedback!'
  );
});

const getTicketActivity = asyncHandler(async (req, res) => {
  const activities = await ticketService.getTicketActivity(
    req.params.id,
    req.user
  );
  return ApiResponse.success(res, { activities }, 'Ticket activity retrieved');
});

const bulkUpdateStatus = asyncHandler(async (req, res) => {
  const count = await ticketService.bulkUpdateStatus(
    req.body.ticketIds,
    req.body.status,
    req.user
  );
  return ApiResponse.success(
    res,
    { updatedCount: count },
    `Updated status on ${count} ticket(s)`
  );
});

const bulkAssignTickets = asyncHandler(async (req, res) => {
  const count = await ticketService.bulkAssignTickets(
    req.body.ticketIds,
    req.body.assignedAgent,
    req.user
  );
  return ApiResponse.success(
    res,
    { updatedCount: count },
    `Updated assignment on ${count} ticket(s)`
  );
});

const reopenTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.reopenTicket(req.params.id, req.user);
  return ApiResponse.success(res, { ticket }, 'Ticket reopened');
});

const closeTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.closeTicket(req.params.id, req.user);
  return ApiResponse.success(res, { ticket }, 'Ticket closed');
});

const escalateTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.escalateTicket(
    req.params.id,
    req.body?.reason || '',
    req.user
  );
  return ApiResponse.success(res, { ticket }, 'Ticket escalated');
});

module.exports = {
  getTickets,
  getTicketById,
  createTicket,
  updateTicket,
  updateStatus,
  assignTicket,
  updatePriority,
  deleteTicket,
  submitSatisfaction,
  getTicketActivity,
  bulkUpdateStatus,
  bulkAssignTickets,
  reopenTicket,
  closeTicket,
  escalateTicket,
};
