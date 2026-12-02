import axiosInstance from './axiosInstance';

export const getCustomerDashboard = () =>
  axiosInstance.get('/analytics/customer/me');

export const getAgentDashboard = (range = 'all') =>
  axiosInstance.get('/analytics/agent/me', { params: { range } });

export const getAdminDashboard = (range = '30d') =>
  axiosInstance.get('/analytics/dashboard', { params: { range } });

export const getTicketAnalytics = (range = '30d') =>
  axiosInstance.get('/analytics/tickets', { params: { range } });

export const getAgentAnalytics = () =>
  axiosInstance.get('/analytics/agents');

export const getCategoryAnalytics = () =>
  axiosInstance.get('/analytics/categories');

export const getAdvancedAnalytics = (range = '30d') =>
  axiosInstance.get('/analytics/advanced', { params: { range } });

export const getReport = (type, limit = 100) =>
  axiosInstance.get(`/reports/${type}`, { params: { limit } });

export const exportReport = (type, format = 'csv') =>
  axiosInstance.get(`/reports/${type}/export`, {
    params: { format },
    responseType: 'blob',
  });
