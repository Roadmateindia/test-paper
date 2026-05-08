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
      role: 'student',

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
          const role = data.user?.role || 'student';
          set({ user: data.user, isLoading: false, isAdmin: role !== 'student', role });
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
        localStorage.removeItem('auth-store');
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, isAdmin: false, role: 'student' });
      },

      fetchProfile: async () => {
        try {
          const { data } = await api.getProfile();
          const role = data.user?.role || 'student';
          set({ user: data.user, isAdmin: role !== 'student', role });
          return data.user;
        } catch (err) {
          if (err.response?.status === 401) {
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('auth-store');
            set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, isAdmin: false, role: 'student' });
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
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        isAdmin: state.isAdmin,
        role: state.role,
      }),
    }
  )
);

export default useAuthStore;
