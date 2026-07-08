import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: BASE_URL, timeout: 30000 });

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && err.response?.data?.code === 'TOKEN_EXPIRED' && !original._retry) {
      original._retry = true;
      try {
        const refreshToken = await SecureStore.getItemAsync('refreshToken');
        const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
        await SecureStore.setItemAsync('accessToken', data.tokens.accessToken);
        await SecureStore.setItemAsync('refreshToken', data.tokens.refreshToken);
        original.headers.Authorization = `Bearer ${data.tokens.accessToken}`;
        return api(original);
      } catch {
        await SecureStore.deleteItemAsync('accessToken');
        await SecureStore.deleteItemAsync('refreshToken');
      }
    }
    return Promise.reject(err);
  }
);

export const sendOTP = (mobile) => api.post('/auth/send-otp', { mobile });
export const verifyOTP = (mobile, otp) => api.post('/auth/verify-otp', { mobile, otp });
export const getProfile = () => api.get('/user/profile');
export const updateProfile = (data) => api.put('/user/profile', data);
export const getUserStats = () => api.get('/user/stats');
export const getCategories = () => api.get('/categories');
export const getSubjects = (catId) => api.get(`/categories/${catId}/subjects`);
export const getInstitutes = (search) => api.get('/institutes', { params: { search } });
export const createTest = (data) => api.post('/tests/create', data);
export const startTest = (testId) => api.post(`/tests/${testId}/start`);
export const submitTest = (testId, answers) => api.post(`/tests/${testId}/submit`, { answers });
export const getTestResult = (testId) => api.get(`/tests/${testId}/result`);
export const getUserTests = (params) => api.get('/tests', { params });

// Groups
export const getGroups = () => api.get('/groups');
export const createGroup = (name, description) => api.post('/groups', { name, description });
export const joinGroup = (invite_code) => api.post('/groups/join', { invite_code });
export const getGroupDetails = (groupId) => api.get(`/groups/${groupId}`);

// Study Logs
export const createStudyLog = (data) => api.post('/study-logs', data);
export const getStudyLogs = (params) => api.get('/study-logs', { params });

// Peer Papers
export const createPeerPaper = (data) => api.post('/papers', data);
export const getAssignedPapers = () => api.get('/papers/assigned');
export const getCreatedPapers = () => api.get('/papers/created');
export const getPaperById = (paperId) => api.get(`/papers/${paperId}`);
export const startPaperAttempt = (assignmentId) => api.post(`/papers/assignments/${assignmentId}/start`);
export const submitPaperAttempt = (attemptId, answers) => api.post(`/papers/attempts/${attemptId}/submit`, { answers });
export const saveAnswerExplanation = (attemptId, questionId, explanation) =>
  api.put(`/papers/attempts/${attemptId}/questions/${questionId}/explanation`, { explanation });

// Subscription
export const activateSubscription = (code) => api.post('/subscription/activate', { code });
export const payWithWallet = () => api.post('/subscription/pay-with-wallet');

// Referrals
export const getReferralStats = () => api.get('/referrals');
export const getLiveUsers = () => api.get('/referrals/live');

// Marketplace
export const getMarketPapers = (params) => api.get('/market/papers', { params });
export const getMyMarketPapers = () => api.get('/market/papers/mine');
export const getPurchasedPapers = () => api.get('/market/papers/purchased');
export const getMarketPaperById = (id) => api.get(`/market/papers/${id}`);
export const createMarketPaper = (data) => api.post('/market/papers', data);
export const addMarketQuestion = (id, data) => api.post(`/market/papers/${id}/questions`, data);
export const deleteMarketQuestion = (paperId, qid) => api.delete(`/market/papers/${paperId}/questions/${qid}`);
export const publishMarketPaper = (id) => api.post(`/market/papers/${id}/publish`);
export const buyMarketPaper = (id) => api.post(`/market/papers/${id}/buy`);
export const getMarketPaperForSolve = (id) => api.get(`/market/papers/${id}/solve`);
export const getMarketPaperForReview = (id) => api.get(`/market/papers/${id}/review`);
export const submitMarketPaperAttempt = (id, answers) => api.post(`/market/papers/${id}/submit`, { answers });

// Wallet
export const getWallet = () => api.get('/wallet');
export const requestWithdrawal = (amount, upi_id) => api.post('/wallet/withdraw', { amount, upi_id });

// Disputes
export const raiseDispute = (questionId, userAnswer, explanation) =>
  api.post(`/disputes/questions/${questionId}`, { user_answer: userAnswer, explanation });
export const getDisputesForPaper = (paperId) => api.get(`/disputes/papers/${paperId}`);
export const resolveDispute = (disputeId, status) => api.put(`/disputes/${disputeId}`, { status });

// Requests
export const submitRequest = (data) => api.post('/requests', data);
export const getMyRequests = () => api.get('/requests/mine');

// Revision
export const getRevisions = () => api.get('/revision');
export const getCompletedRevisions = () => api.get('/revision/completed');
export const triggerRevisionCheck = () => api.post('/revision/trigger');
export const getRevisionConfig = () => api.get('/revision/config');

// Chat
export const getGroupMessages = (groupId, afterId = 0) => api.get(`/chat/group/${groupId}`, { params: { after: afterId } });
export const sendGroupMessage = (groupId, message) => api.post(`/chat/group/${groupId}`, { message });
export const getDirectMessages = (userId, afterId = 0) => api.get(`/chat/dm/${userId}`, { params: { after: afterId } });
export const sendDirectMessage = (userId, message) => api.post(`/chat/dm/${userId}`, { message });

// Notes
export const getGroupNotes = (groupId) => api.get(`/notes/groups/${groupId}`);
export const createGroupNote = (groupId, data) => api.post(`/notes/groups/${groupId}`, data);

// Notifications
export const getNotifications = () => api.get('/notifications');
export const markAllNotificationsRead = () => api.post('/notifications/read-all');
export const getGamificationStats = () => api.get('/notifications/gamification');

export default api;
