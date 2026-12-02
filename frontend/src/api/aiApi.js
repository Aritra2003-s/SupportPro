import axiosInstance from './axiosInstance';

export const analyzeTicket = (ticketId) =>
  axiosInstance.post('/ai/analyze-ticket', { ticketId });

export const categorizeTicket = (ticketId) =>
  axiosInstance.post('/ai/categorize', { ticketId });

export const suggestReply = (ticketId) =>
  axiosInstance.post('/ai/suggest-reply', { ticketId });

export const analyzeSentiment = (ticketId) =>
  axiosInstance.post('/ai/sentiment', { ticketId });

export const summarizeTicket = (ticketId) =>
  axiosInstance.post('/ai/summarize', { ticketId });

export const detectDuplicates = (ticketId) =>
  axiosInstance.post('/ai/duplicates', { ticketId });

export const askCustomerAssistant = (question) =>
  axiosInstance.post('/ai/customer-assistant', { question });

export const getAiInsights = () => axiosInstance.get('/ai/insights');
