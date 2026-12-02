import axiosInstance from './axiosInstance';

export const uploadFiles = (files, ticketId = null) => {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  if (ticketId) {
    formData.append('ticketId', ticketId);
  }
  return axiosInstance.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const deleteAttachment = (id) =>
  axiosInstance.delete(`/upload/${id}`);
