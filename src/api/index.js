import api from './client.js';

export const authApi = {
  login: (payload) => api.post('/auth/login', payload),
  register: (payload) => api.post('/auth/register', payload),
  requestPasswordReset: (payload) => api.post('/auth/forgot-password', payload),
  resendPasswordResetOtp: (payload) => api.post('/auth/forgot-password/resend', payload),
  verifyPasswordResetOtp: (payload) => api.post('/auth/forgot-password/verify', payload),
  resetPassword: (payload) => api.post('/auth/forgot-password/reset', payload),
  me: () => api.get('/auth/me'),
  updateProfile: (payload) => api.put('/auth/me', payload),
  changePassword: (payload) => api.put('/auth/me/password', payload)
};

export const quizApi = {
  list: (params) => api.get('/quizzes', { params }),
  available: (params) => api.get('/quizzes/student/available', { params }),
  subjects: () => api.get('/quizzes/student/subjects'),
  searchOptions: () => api.get('/quizzes/student/search-options'),
  searchAcademic: (payload) => api.post('/quizzes/student/search', payload),
  myQuizzes: (params) => api.get('/quizzes/teacher/my-quizzes', { params }),
  get: (id) => api.get(`/quizzes/${id}`),
  create: (payload) => api.post('/quizzes', payload),
  update: (id, payload) => api.put(`/quizzes/${id}`, payload),
  remove: (id) => api.delete(`/quizzes/${id}`),
  publish: (id) => api.patch(`/quizzes/${id}/publish`),
  statistics: (id) => api.get(`/quizzes/${id}/statistics`),
  listQuestions: (id) => api.get(`/quizzes/${id}/questions`),
  createQuestion: (id, payload) => api.post(`/quizzes/${id}/questions`, payload),
  uploadPdf: (id, file) => {
    const formData = new FormData();
    formData.append('pdf', file);
    return api.post(`/quizzes/${id}/pdf`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  removePdf: (id) => api.delete(`/quizzes/${id}/pdf`),
  extractQuestions: (id, file, answerKeyFile) => {
    if (!file && !answerKeyFile) {
      return api.post(`/quizzes/${id}/extract-questions`, {}, { timeout: 60000 });
    }
    const formData = new FormData();
    if (file) formData.append('pdf', file);
    if (answerKeyFile) formData.append('answerKeyPdf', answerKeyFile);
    return api.post(`/quizzes/${id}/extract-questions`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000
    });
  },
  latestExtraction: (id) => api.get(`/quizzes/${id}/extraction`),
  getExtraction: (id, extractionId) => api.get(`/quizzes/${id}/extraction/${extractionId}`),
  validateExtraction: (id, payload) =>
    api.post(`/quizzes/${id}/extraction/validate`, payload, { timeout: 60000 }),
  submitExamInfo: (id, payload) => api.post(`/quizzes/${id}/exam-info`, payload),
  start: (id, payload = {}) => api.post(`/quizzes/${id}/start`, payload),
  listAuthorizedStudents: (id, params) => api.get(`/quizzes/${id}/authorized-students`, { params }),
  addAuthorizedStudent: (id, payload) => api.post(`/quizzes/${id}/authorized-students`, payload),
  uploadAuthorizedStudents: (id, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/quizzes/${id}/authorized-students/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  removeAuthorizedStudent: (id, studentId) => api.delete(`/quizzes/${id}/authorized-students/${studentId}`),
  getAttemptHistory: (id, params) => api.get(`/quizzes/${id}/attempt-history`, { params }),
  uploadStudentListPdf: (id, file) => {
    const formData = new FormData();
    formData.append('studentListPdf', file);
    return api.post(`/quizzes/${id}/student-list/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  extractStudentList: (id) => api.post(`/quizzes/${id}/student-list/extract`),
  confirmStudentList: (id, payload) => api.post(`/quizzes/${id}/student-list/confirm`, payload),
  getStudentListStatus: (id) => api.get(`/quizzes/${id}/student-list/status`),
  verifyStudentRollNumber: (id, rollNumber) => api.get(`/quizzes/${id}/verify-roll-number`, { params: { rollNumber } })
};

export const questionApi = {
  update: (id, payload) => api.put(`/questions/${id}`, payload),
  remove: (id) => api.delete(`/questions/${id}`)
};

export const attemptApi = {
  get: (id) => api.get(`/attempts/${id}`),
  saveAnswer: (id, payload) => api.patch(`/attempts/${id}/answer`, payload),
  submit: (id, payload = {}) => api.post(`/attempts/${id}/submit`, payload),
  reportViolation: (id, payload) => api.post(`/attempts/${id}/violations`, payload),
  violations: (id) => api.get(`/attempts/${id}/violations`),
  my: () => api.get('/attempts/my'),
  all: (params) => api.get('/attempts', { params }),
  reset: (id) => api.post(`/attempts/${id}/reset`)
};

export const resultApi = {
  my: () => api.get('/results/student/my-results'),
  get: (id) => api.get(`/results/${id}`),
  byAttempt: (attemptId) => api.get(`/results/attempt/${attemptId}`),
  all: (params) => api.get('/results', { params }),
  export: (params) => api.get('/results/export', { params, responseType: 'blob' })
};

export const teacherApi = {
  dashboard: () => api.get('/teacher/dashboard'),
  topStudents: (params) => api.get('/teacher/dashboard/top-students', { params })
};

export const registeredStudentApi = {
  list: (params) => api.get('/teacher/registered-students', { params }),
  create: (payload) => api.post('/teacher/registered-students', payload),
  bulk: (file) => {
    const formData = new FormData();
    formData.append('csv', file);
    return api.post('/teacher/registered-students/bulk', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  bulkPdf: (file) => {
    const formData = new FormData();
    formData.append('registeredStudentsPdf', file);
    return api.post('/teacher/registered-students/bulk-pdf', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  confirmPdf: (payload) => api.post('/teacher/registered-students/confirm-pdf', payload),
  update: (id, payload) => api.put(`/teacher/registered-students/${id}`, payload),
  remove: (id) => api.delete(`/teacher/registered-students/${id}`),
  verify: (quizId, rollNumber) =>
    api.get('/teacher/registered-students/verify', { params: { quizId, rollNumber } })
};

// Backwards-compatible alias for older imports.
export const adminApi = teacherApi;

export const userApi = {
  list: (params) => api.get('/users', { params }),
  get: (id) => api.get(`/users/${id}`),
  create: (payload) => api.post('/users', payload),
  update: (id, payload) => api.put(`/users/${id}`, payload),
  resetPassword: (id, payload) => api.put(`/users/${id}/password`, payload),
  remove: (id) => api.delete(`/users/${id}`)
};
