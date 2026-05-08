import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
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
export const adminCreateUser = (data) => api.post('/admin/users', data);
export const adminUpdateUser = (id, data) => api.put(`/admin/users/${id}`, data);

export const adminGetTests = (params) => api.get('/admin/tests', { params });

export default api;
