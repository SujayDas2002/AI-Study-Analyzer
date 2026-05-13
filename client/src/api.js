import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export const documents = {
  upload: (formData, onProgress) =>
    api.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => onProgress?.(Math.round((e.loaded * 100) / e.total)),
    }),
  list: () => api.get('/documents'),
  status: (id) => api.get(`/documents/${id}/status`),
  delete: (id) => api.delete(`/documents/${id}`),
};

export const chat = {
  ask: (documentId, question) => api.post('/chat', { documentId, question }),
};

export const quiz = {
  generate: (documentId, numQuestions) => api.post('/quiz/generate', { documentId, numQuestions }),
  list: (documentId) => api.get('/quiz', { params: { documentId } }),
  get: (id) => api.get(`/quiz/${id}`),
  submit: (id, answers) => api.post(`/quiz/${id}/submit`, { answers }),
  delete: (id) => api.delete(`/quiz/${id}`),
};

export const flashcards = {
  generate: (documentId, count) => api.post('/flashcards/generate', { documentId, count }),
  list: (documentId) => api.get('/flashcards', { params: { documentId } }),
  due: (documentId) => api.get('/flashcards/due', { params: { documentId } }),
  review: (id, rating) => api.patch(`/flashcards/${id}/review`, { rating }),
  create: (documentId, front, back) => api.post('/flashcards', { documentId, front, back }),
  delete: (id) => api.delete(`/flashcards/${id}`),
};

export const progress = {
  list: (documentId) => api.get('/progress', { params: { documentId } }),
  addStudyTime: (documentId, seconds) =>
    api.patch(`/progress/${documentId}/study-time`, { seconds }),
};
