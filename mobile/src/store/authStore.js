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
      try {
        const { data } = await api.getProfile();
        set({ user: data.user, isAuthenticated: true });
      } catch {
        // Token invalid or expired — clear it so Login screen shows
        await SecureStore.deleteItemAsync('accessToken');
        await SecureStore.deleteItemAsync('refreshToken');
        set({ user: null, isAuthenticated: false });
      }
    }
  },

  login: async (mobile, otp) => {
    set({ isLoading: true });
    try {
      const { data } = await api.verifyOTP(mobile, otp);
      await SecureStore.setItemAsync('accessToken', data.tokens.accessToken);
      await SecureStore.setItemAsync('refreshToken', data.tokens.refreshToken);
      // Fetch full profile so user has nested category/institute objects
      // Fall back to OTP response user if the profile call fails
      let user = data.user;
      try {
        const profileRes = await api.getProfile();
        user = profileRes.data.user;
      } catch {}
      set({ user, isAuthenticated: true, isLoading: false });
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
    // Re-fetch full profile to get nested category/institute; keep existing user if it fails
    try {
      const profileRes = await api.getProfile();
      set({ user: { ...profileRes.data.user, profileCompleted: true } });
    } catch {
      set({ user: { ...get().user, ...data.user, profileCompleted: true } });
    }
    return data;
  },
}));

export default useAuthStore;
