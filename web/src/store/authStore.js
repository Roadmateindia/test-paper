import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import * as api from '../utils/api';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isLoading: false,
      isAuthenticated: false,
      isAdmin: false,

      setTokens: (tokens) => {
        localStorage.setItem('accessToken', tokens.accessToken);
        localStorage.setItem('refreshToken', tokens.refreshToken);
        set({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, isAuthenticated: true });
      },

      setUser: (user) => set({ user }),

      login: async (mobile, otp) => {
        set({ isLoading: true });
        try {
          const { data } = await api.verifyOTP(mobile, otp);
          get().setTokens(data.tokens);
          set({ user: data.user, isLoading: false, isAdmin: !!data.user?.isAdmin, hasSubscription: !!data.user?.hasSubscription });
          return data;
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      logout: async () => {
        try { await api.logout(); } catch {}
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, isAdmin: false });
      },

      fetchProfile: async () => {
        try {
          const { data } = await api.getProfile();
          set({ user: data.user, isAdmin: !!data.user?.isAdmin, hasSubscription: !!data.user?.hasSubscription });
          return data.user;
        } catch (err) {
          if (err.response?.status === 401) {
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('auth-store');
            set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
          }
        }
      },

      updateProfile: async (profileData) => {
        const { data } = await api.updateProfile(profileData);
        set({ user: { ...get().user, ...data.user, profileCompleted: data.user.profileCompleted } });
        return data;
      },
    }),
    {
      name: 'auth-store',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated, isAdmin: state.isAdmin, hasSubscription: state.hasSubscription }),
    }
  )
);

export default useAuthStore;
