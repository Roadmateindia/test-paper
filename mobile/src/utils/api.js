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

export default api;
