import { api } from './api';

export const userService = {
  getMe: () => api.get('/users/me').then((r) => r.data),
  updateMe: (payload) => api.put('/users/me', payload).then((r) => r.data),
  recordRecentSelection: (payload) => api.post('/users/me/recent-selections', payload).then((r) => r.data),
  deleteMe: () => api.delete('/users/me').then((r) => r.data),
};

export const catalogueService = {
  getSectors: () => api.get('/sectors').then((r) => r.data),
  getSectorWebsites: (sectorId) => api.get(`/sectors/${sectorId}/websites`).then((r) => r.data),
  getWebsites: (params) => api.get('/websites', { params }).then((r) => r.data),
  getWebsite: (websiteId) => api.get(`/websites/${websiteId}`).then((r) => r.data),
};

export const savedWebsiteService = {
  list: (sectorId) => api.get('/saved-websites', { params: sectorId ? { sectorId } : undefined }).then((r) => r.data),
  create: (payload) => api.post('/saved-websites', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/saved-websites/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/saved-websites/${id}`).then((r) => r.data),
};

export const knowledgeBaseService = {
  init: (payload) => api.post('/knowledge-bases', payload).then((r) => r.data),
  persist: (id) => api.post(`/knowledge-bases/${id}/persist`).then((r) => r.data),
  ingestUrl: (payload) => api.post('/knowledge-bases/ingest-url', payload, { timeout: 120000 }).then((r) => r.data),
  uploadDocument: (formData, onUploadProgress) =>
    api
      .post('/knowledge-bases/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
        onUploadProgress,
      })
      .then((r) => r.data),
  ingestFaq: (id, payload) => api.post(`/knowledge-bases/${id}/faq`, payload).then((r) => r.data),
  getStatus: (id) => api.get(`/knowledge-bases/${id}/status`).then((r) => r.data),
  getSources: (id) => api.get(`/knowledge-bases/${id}/sources`).then((r) => r.data),
  refresh: (id) => api.post(`/knowledge-bases/${id}/refresh`, {}, { timeout: 120000 }).then((r) => r.data),
  deleteSource: (id, sourceId) => api.delete(`/knowledge-bases/${id}/sources/${sourceId}`).then((r) => r.data),
  remove: (id) => api.delete(`/knowledge-bases/${id}`).then((r) => r.data),
};

export const organizationService = {
  list: () => api.get('/organizations').then((r) => r.data),
  create: (payload) => api.post('/organizations', payload).then((r) => r.data),
  get: (id) => api.get(`/organizations/${id}`).then((r) => r.data),
  update: (id, payload) => api.put(`/organizations/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/organizations/${id}`).then((r) => r.data),
  getAgent: (id) => api.get(`/organizations/${id}/agent`).then((r) => r.data),
  saveAgent: (id, payload) => api.post(`/organizations/${id}/agent`, payload).then((r) => r.data),
  updateAgent: (id, payload) => api.put(`/organizations/${id}/agent`, payload).then((r) => r.data),
};

export const chatService = {
  query: (payload) => api.post('/chat/query', payload, { timeout: 60000 }).then((r) => r.data),
};

export const feedbackService = {
  submit: (payload) => api.post('/feedback', payload).then((r) => r.data),
};
