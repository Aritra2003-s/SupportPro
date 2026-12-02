import axiosInstance from './axiosInstance';

export const login = (credentials) =>
  axiosInstance.post('/auth/login', credentials);

export const register = (userData) =>
  axiosInstance.post('/auth/register', userData);

export const refreshToken = () =>
  axiosInstance.post('/auth/refresh-token');

export const logout = () =>
  axiosInstance.post('/auth/logout');

export const logoutAll = () =>
  axiosInstance.post('/auth/logout-all');

export const getSessions = () =>
  axiosInstance.get('/auth/sessions');

export const revokeSession = (sessionId) =>
  axiosInstance.delete(`/auth/sessions/${sessionId}`);

export const getMe = () =>
  axiosInstance.get('/auth/me');

export const updateProfile = (data) =>
  axiosInstance.put('/auth/update-profile', data);

export const changePassword = (data) =>
  axiosInstance.put('/auth/change-password', data);

export const forgotPassword = (email) =>
  axiosInstance.post('/auth/forgot-password', { email });

export const resetPassword = (token, data) =>
  axiosInstance.post(`/auth/reset-password/${token}`, data);
