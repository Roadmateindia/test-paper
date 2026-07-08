import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor: attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const clearAuthStorage = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('auth-store');
};

// Response interceptor: auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      const code = err.response?.data?.code;
      if (code === 'TOKEN_EXPIRED') {
        original._retry = true;
        try {
          const refreshToken = localStorage.getItem('refreshToken');
          const { data } = await axios.post('/api/auth/refresh', { refreshToken });
          localStorage.setItem('accessToken', data.tokens.accessToken);
          localStorage.setItem('refreshToken', data.tokens.refreshToken);
          original.headers.Authorization = `Bearer ${data.tokens.accessToken}`;
          return api(original);
        } catch {
          clearAuthStorage();
          window.location.href = '/login';
          return Promise.reject(err);
        }
      }
      // Token is invalid or user no longer exists — clear session
      if (code === 'USER_NOT_FOUND' || err.response?.data?.message === 'User not found or inactive') {
        clearAuthStorage();
        window.location.href = '/login';
        return Promise.reject(err);
      }
    }
    return Promise.reject(err);
  }
);

// Auth
export const sendOTP = (mobile) => api.post('/auth/send-otp', { mobile });
export const verifyOTP = (mobile, otp) => api.post('/auth/verify-otp', { mobile, otp });
export const refreshToken = (token) => api.post('/auth/refresh', { refreshToken: token });
export const logout = () => api.post('/auth/logout');

// User
export const getProfile = () => api.get('/user/profile');
export const updateProfile = (data) => api.put('/user/profile', data);
export const getUserStats = () => api.get('/user/stats');

// Categories & Institutes
export const getCategories = () => api.get('/categories');
export const getSubjects = (categoryId) => api.get(`/categories/${categoryId}/subjects`);
export const getInstitutes = (search) => api.get('/institutes', { params: { search } });

// Tests
export const createTest = (data) => api.post('/tests/create', data);
export const startTest = (testId) => api.post(`/tests/${testId}/start`);
export const submitTest = (testId, answers) => api.post(`/tests/${testId}/submit`, { answers });
export const getTestResult = (testId) => api.get(`/tests/${testId}/result`);
export const getUserTests = (params) => api.get('/tests', { params });
export const getActiveTest = () => api.get('/tests/active');

// Admin
export const adminGetDashboard = () => api.get('/admin/dashboard');
export const adminGetQuestions = (params) => api.get('/admin/questions', { params });
export const adminCreateQuestion = (data) => api.post('/admin/questions', data);
export const adminUpdateQuestion = (id, data) => api.put(`/admin/questions/${id}`, data);
export const adminDeleteQuestion = (id) => api.delete(`/admin/questions/${id}`);

export const adminGetCategories = () => api.get('/admin/categories');
export const adminCreateCategory = (data) => api.post('/admin/categories', data);
export const adminUpdateCategory = (id, data) => api.put(`/admin/categories/${id}`, data);

export const adminGetSubjects = (params) => api.get('/admin/subjects', { params });
export const adminCreateSubject = (data) => api.post('/admin/subjects', data);
export const adminUpdateSubject = (id, data) => api.put(`/admin/subjects/${id}`, data);

export const adminGetInstitutes = () => api.get('/admin/institutes');
export const adminCreateInstitute = (data) => api.post('/admin/institutes', data);
export const adminUpdateInstitute = (id, data) => api.put(`/admin/institutes/${id}`, data);

export const adminGetUsers = (params) => api.get('/admin/users', { params });
export const adminUpdateUser = (id, data) => api.put(`/admin/users/${id}`, data);

export const adminGetTests = (params) => api.get('/admin/tests', { params });

// Groups
export const getGroups = () => api.get('/groups');
export const createGroup = (name, description) => api.post('/groups', { name, description });
export const joinGroup = (invite_code) => api.post('/groups/join', { invite_code });
export const getGroupDetails = (groupId) => api.get(`/groups/${groupId}`);

// Study Logs
export const createStudyLog = (data) => api.post('/study-logs', data);
export const getStudyLogs = (params) => api.get('/study-logs', { params });
export const getStudyLogById = (id) => api.get(`/study-logs/${id}`);

// Peer Papers
export const createPeerPaper = (data) => api.post('/papers', data);
export const getAssignedPapers = () => api.get('/papers/assigned');
export const getCreatedPapers = () => api.get('/papers/created');
export const getPaperById = (paperId) => api.get(`/papers/${paperId}`);
export const startPaperAttempt = (assignmentId) => api.post(`/papers/assignments/${assignmentId}/start`);
export const submitPaperAttempt = (attemptId, answers) => api.post(`/papers/attempts/${attemptId}/submit`, { answers });
export const getPaperAttemptResult = (attemptId) => api.get(`/papers/attempts/${attemptId}/result`);

// Revision
export const getRevisions = () => api.get('/revision');
export const getCompletedRevisions = () => api.get('/revision/completed');
export const markRevisionComplete = (revisionId) => api.post(`/revision/${revisionId}/complete`);
export const triggerRevisionCheck = () => api.post('/revision/trigger');
export const getRevisionConfig = () => api.get('/revision/config');

// Notifications
export const getNotifications = () => api.get('/notifications');
export const markAllNotificationsRead = () => api.post('/notifications/read-all');
export const getGamificationStats = () => api.get('/notifications/gamification');

// Groups (update)
export const updateGroup = (groupId, data) => api.put(`/groups/${groupId}`, data);

// Chat
export const getGroupMessages = (groupId, afterId = 0) => api.get(`/chat/group/${groupId}`, { params: { after: afterId } });
export const sendGroupMessage = (groupId, message) => api.post(`/chat/group/${groupId}`, { message });
export const getDirectMessages = (userId, afterId = 0) => api.get(`/chat/dm/${userId}`, { params: { after: afterId } });
export const sendDirectMessage = (userId, message) => api.post(`/chat/dm/${userId}`, { message });

// Disputes
export const raiseDispute = (questionId, data) => api.post(`/disputes/questions/${questionId}`, data);
export const getPaperDisputes = (paperId) => api.get(`/disputes/papers/${paperId}`);
export const resolveDispute = (disputeId, status) => api.put(`/disputes/${disputeId}`, { status });

// Notes
export const getGroupNotes = (groupId) => api.get(`/notes/groups/${groupId}`);
export const createGroupNote = (groupId, data) => api.post(`/notes/groups/${groupId}`, data);

// User Requests
export const adminGetRequests = (params) => api.get('/requests', { params });
export const adminUpdateRequest = (id, data) => api.put(`/requests/${id}`, data);

// Admin Notifications
export const broadcastNotification = (data) => api.post('/admin/notify/broadcast', data);
export const getAdminBroadcasts = () => api.get('/admin/notify/broadcasts');

// Bulk Upload (admin)
export const adminDownloadBulkTemplate = async () => {
  const res = await api.get('/admin/questions/bulk-template', { responseType: 'blob' });
  const url = URL.createObjectURL(res.data);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'question_template.csv');
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
export const adminBulkUpload = (formData) => api.post('/admin/questions/bulk-upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const adminGetBulkUploads = () => api.get('/admin/bulk-uploads');
export const adminGetBulkUploadById = (id) => api.get(`/admin/bulk-uploads/${id}`);
export const adminApproveBulkUpload = (id, category_id, subject_id) => api.post(`/admin/bulk-uploads/${id}/approve`, { category_id, subject_id });
export const adminRejectBulkUpload = (id, reason) => api.post(`/admin/bulk-uploads/${id}/reject`, { reason });

// Subscription
export const getSubscriptionStatus = () => api.get('/subscription');
export const activateSubscription = (code) => api.post('/subscription/activate', { code });
export const payWithWallet = () => api.post('/subscription/pay-with-wallet');
export const adminGetPromoCodes = () => api.get('/subscription/admin/promo-codes');
export const adminCreatePromoCode = (data) => api.post('/subscription/admin/promo-codes', data);
export const adminDeactivatePromoCode = (id) => api.delete(`/subscription/admin/promo-codes/${id}`);
export const adminGetSubscriptions = () => api.get('/subscription/admin/list');

// Marketplace
export const getMarketPapers = (params) => api.get('/market/papers', { params });
export const getMyMarketPapers = () => api.get('/market/papers/mine');
export const getPurchasedPapers = () => api.get('/market/papers/purchased');
export const getMarketPaperById = (id) => api.get(`/market/papers/${id}`);
export const createMarketPaper = (data) => api.post('/market/papers', data);
export const updateMarketPaper = (id, data) => api.put(`/market/papers/${id}`, data);
export const addMarketQuestion = (id, data) => api.post(`/market/papers/${id}/questions`, data);
export const deleteMarketQuestion = (paperId, qid) => api.delete(`/market/papers/${paperId}/questions/${qid}`);
export const publishMarketPaper = (id) => api.post(`/market/papers/${id}/publish`);
export const buyMarketPaper = (id) => api.post(`/market/papers/${id}/buy`);
export const getMarketPaperForSolve = (id) => api.get(`/market/papers/${id}/solve`);
export const getMarketPaperForReview = (id) => api.get(`/market/papers/${id}/review`);
export const submitMarketPaperAttempt = (id, answers) => api.post(`/market/papers/${id}/submit`, { answers });
export const adminGetMarketPapers = (params) => api.get('/market/admin/papers', { params });
export const adminGetMarketPaperQuestions = (id) => api.get(`/market/admin/papers/${id}/questions`);
export const adminApproveMarketPaper = (id) => api.post(`/market/admin/papers/${id}/approve`);
export const adminRejectMarketPaper = (id, note) => api.post(`/market/admin/papers/${id}/reject`, { note });

// Referrals
export const getReferralStats = () => api.get('/referrals');
export const getLiveUsers = () => api.get('/referrals/live');
export const adminGetReferralStats = () => api.get('/referrals/admin/stats');

// Wallet
export const getWallet = () => api.get('/wallet');
export const requestWithdrawal = (amount, upi_id) => api.post('/wallet/withdraw', { amount, upi_id });
export const adminGetWithdrawals = (status) => api.get('/wallet/admin/withdrawals', { params: { status } });
export const adminProcessWithdrawal = (id, approved, note) => api.post(`/wallet/admin/withdrawals/${id}/process`, { approved, note });
export const adminCreditUserWallet = (userId, amount, description) => api.post('/wallet/admin/credit', { userId, amount, description });
export const adminGetUserWallet = (userId) => api.get(`/wallet/admin/user/${userId}`);

export default api;
