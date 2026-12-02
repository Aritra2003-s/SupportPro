import axiosInstance from './axiosInstance';

export const getTickets = (params) =>
  axiosInstance.get('/tickets', { params });

export const getTicketById = (id) => axiosInstance.get(`/tickets/${id}`);

export const getTicketActivity = (id) =>
  axiosInstance.get(`/tickets/${id}/activity`);

export const createTicket = (data) => axiosInstance.post('/tickets', data);

export const updateTicket = (id, data) =>
  axiosInstance.patch(`/tickets/${id}`, data);

export const updateTicketStatus = (id, status) =>
  axiosInstance.patch(`/tickets/${id}/status`, { status });

export const assignTicket = (id, assignedAgent) =>
  axiosInstance.patch(`/tickets/${id}/assign`, { assignedAgent });

export const updateTicketPriority = (id, priority) =>
  axiosInstance.patch(`/tickets/${id}/priority`, { priority });

export const deleteTicket = (id) => axiosInstance.delete(`/tickets/${id}`);

export const bulkUpdateStatus = (ticketIds, status) =>
  axiosInstance.patch('/tickets/bulk/status', { ticketIds, status });

export const bulkAssignTickets = (ticketIds, assignedAgent) =>
  axiosInstance.patch('/tickets/bulk/assign', { ticketIds, assignedAgent });

export const submitSatisfaction = (id, data) =>
  axiosInstance.post(`/tickets/${id}/satisfaction`, data);

export const reopenTicket = (id) =>
  axiosInstance.patch(`/tickets/${id}/reopen`);

export const closeTicket = (id) =>
  axiosInstance.patch(`/tickets/${id}/close`);

export const escalateTicket = (id, reason = '') =>
  axiosInstance.patch(`/tickets/${id}/escalate`, { reason });

export const getInternalNotes = () =>
  axiosInstance.get('/comments/internal-notes');

export const getTicketComments = (ticketId) =>
  axiosInstance.get(`/tickets/${ticketId}/comments`);

export const addTicketComment = (ticketId, data) =>
  axiosInstance.post(`/tickets/${ticketId}/comments`, data);

export const updateComment = (id, body) =>
  axiosInstance.put(`/comments/${id}`, { body });

export const deleteComment = (id) => axiosInstance.delete(`/comments/${id}`);

export const getAgentsList = () => axiosInstance.get('/users/agents');

export const getCustomersList = () => axiosInstance.get('/users/customers');
