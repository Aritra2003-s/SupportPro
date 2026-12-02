import axiosInstance from './axiosInstance';

// Workflows
export const getWorkflows = () => axiosInstance.get('/workflows');
export const createWorkflow = (data) => axiosInstance.post('/workflows', data);
export const updateWorkflow = (id, data) =>
  axiosInstance.put(`/workflows/${id}`, data);
export const toggleWorkflow = (id) =>
  axiosInstance.patch(`/workflows/${id}/toggle`);
export const deleteWorkflow = (id) => axiosInstance.delete(`/workflows/${id}`);
export const getWorkflowLogs = () => axiosInstance.get('/workflows/logs');

// Webhooks
export const getWebhooks = () => axiosInstance.get('/webhooks');
export const createWebhook = (data) => axiosInstance.post('/webhooks', data);
export const updateWebhook = (id, data) =>
  axiosInstance.put(`/webhooks/${id}`, data);
export const deleteWebhook = (id) => axiosInstance.delete(`/webhooks/${id}`);
export const getWebhookLogs = (id) => axiosInstance.get(`/webhooks/${id}/logs`);
export const getAllWebhookLogs = () => axiosInstance.get('/webhooks/logs');
export const retryWebhookLog = (logId) =>
  axiosInstance.post(`/webhooks/logs/${logId}/retry`);
export const testWebhook = (id) => axiosInstance.post(`/webhooks/${id}/test`);
export const verifyWebhookSignature = (data) =>
  axiosInstance.post('/webhooks/verify-signature', data);

// API Keys
export const getApiKeys = () => axiosInstance.get('/api-keys');
export const createApiKey = (data) => axiosInstance.post('/api-keys', data);
export const toggleApiKey = (id) =>
  axiosInstance.patch(`/api-keys/${id}/toggle`);
export const deleteApiKey = (id) => axiosInstance.delete(`/api-keys/${id}`);

// Canned Responses
export const getCannedResponses = () =>
  axiosInstance.get('/canned-responses');
export const createCannedResponse = (data) =>
  axiosInstance.post('/canned-responses', data);
export const updateCannedResponse = (id, data) =>
  axiosInstance.put(`/canned-responses/${id}`, data);
export const deleteCannedResponse = (id) =>
  axiosInstance.delete(`/canned-responses/${id}`);

// Settings & SLA
export const getSettings = () => axiosInstance.get('/settings');
export const updateSettings = (data) => axiosInstance.put('/settings', data);
export const upsertSlaPolicy = (data) =>
  axiosInstance.put('/settings/sla', data);
export const triggerSlaCheck = () =>
  axiosInstance.post('/settings/sla/check');
export const getIntegrationsStatus = () =>
  axiosInstance.get('/settings/integrations');
export const getActiveSessions = () =>
  axiosInstance.get('/settings/sessions');
export const revokeSession = (id) =>
  axiosInstance.delete(`/settings/sessions/${id}`);

// Activity Logs
export const getActivityLogs = (params = {}) =>
  axiosInstance.get('/activity-logs', { params });

// Knowledge Base
export const getKnowledgeArticles = (params = {}) =>
  axiosInstance.get('/knowledge-articles', { params });
export const createKnowledgeArticle = (data) =>
  axiosInstance.post('/knowledge-articles', data);
export const updateKnowledgeArticle = (id, data) =>
  axiosInstance.patch(`/knowledge-articles/${id}`, data);
export const deleteKnowledgeArticle = (id) =>
  axiosInstance.delete(`/knowledge-articles/${id}`);

// Users (Agents & Customers)
export const getAgents = (params = {}) =>
  axiosInstance.get('/users/agents', { params });
export const getAgentDetails = (id) =>
  axiosInstance.get(`/users/agents/${id}`);
export const createAgent = (data) =>
  axiosInstance.post('/users/agents', data);
export const updateAgent = (id, data) =>
  axiosInstance.patch(`/users/agents/${id}`, data);
export const updateAgentAvailability = (id, agentAvailability) =>
  axiosInstance.patch(`/users/agents/${id}/availability`, {
    agentAvailability,
  });
export const getCustomers = (params = {}) =>
  axiosInstance.get('/users/customers', { params });
export const getCustomerDetails = (id) =>
  axiosInstance.get(`/users/customers/${id}`);
export const createCustomer = (data) =>
  axiosInstance.post('/users/customers', data);
export const updateCustomer = (id, data) =>
  axiosInstance.patch(`/users/customers/${id}`, data);
export const deleteCustomer = (id) =>
  axiosInstance.delete(`/users/customers/${id}`);
export const createUser = (data) => axiosInstance.post('/users', data);
export const toggleUserStatus = (id) =>
  axiosInstance.patch(`/users/${id}/status`);
