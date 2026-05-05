import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import * as api from '../utils/api';

const useAuthStore = create((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,

  initialize: async () => {
    const token = await SecureStore.getItemAsync('accessToken');
    if (token) {
      set({ isAuthenticated: true });
      try {
        const { data } = await api.getProfile();
        set({ user: data.user });
      } catch {}
    }
  },

  login: async (mobile, otp) => {
    set({ isLoading: true });
    try {
      const { data } = await api.verifyOTP(mobile, otp);
      await SecureStore.setItemAsync('accessToken', data.tokens.accessToken);
      await SecureStore.setItemAsync('refreshToken', data.tokens.refreshToken);
      set({ user: data.user, isAuthenticated: true, isLoading: false });
      return data;
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    await SecureStore.deleteItemAsync('accessToken');
    await SecureStore.deleteItemAsync('refreshToken');
    set({ user: null, isAuthenticated: false });
  },

  updateUser: (updates) => set({ user: { ...get().user, ...updates } }),

  updateProfile: async (profileData) => {
    const { data } = await api.updateProfile(profileData);
    set({ user: { ...get().user, ...data.user, profileCompleted: data.user.profileCompleted } });
    return data;
  },
}));

export default useAuthStore;
