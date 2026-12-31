import { api } from './api.js';

const crud = (path) => ({
  list: (params) => api.get(path, params),
  get: (id) => api.get(`${path}/${id}`),
  create: (data) => api.post(path, data),
  update: (id, data) => api.put(`${path}/${id}`, data),
  remove: (id) => api.del(`${path}/${id}`),
});

export const auth = {
  login: (data) => api.post('/auth/login', data),
  demo: (role) => api.post('/auth/demo', { role }),
  requestOtp: (data) => api.post('/auth/otp', data),
  verifyOtp: (data) => api.post('/auth/otp/verify', data),
  setMpin: (data) => api.post('/auth/mpin', data),
};
export const members = { ...crud('/members'), renew: (id, data) => api.post(`/members/${id}/renew`, data) };
export const trainers = crud('/trainers');
export const designations = crud('/designations');
export const plans = crud('/plans');
export const accessTypes = crud('/access-types');
export const announcements = crud('/announcements');
export const feedback = crud('/feedback');
export const payments = { ...crud('/payments'), decide: (id, data) => api.post(`/payments/${id}/decide`, data) };
export const progress = crud('/progress');
export const notifications = { ...crud('/notifications'), readAll: () => api.post('/notifications/read') };
export const attendance = {
  day: (params) => api.get('/attendance', params),
  report: (params) => api.get('/attendance/report', params),
  mine: () => api.get('/attendance/mine'),
  scan: (data) => api.post('/attendance/scan', data),
  remove: (id) => api.del(`/attendance/${id}`),
};
export const dashboard = { admin: () => api.get('/dashboard'), me: () => api.get('/me') };
export const gym = { get: () => api.get('/gym'), update: (data) => api.put('/gym', data) };
export const profile = {
  update: (data) => api.put('/me', data),
  setMpin: (data) => api.post('/me/mpin', data),
};
export const subscriptions = { mine: () => api.get('/subscriptions/mine') };
