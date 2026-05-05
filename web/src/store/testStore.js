import { create } from 'zustand';
import * as api from '../utils/api';

const useTestStore = create((set, get) => ({
  currentTest: null,
  answers: {},
  timeLeft: 0,
  isSubmitting: false,
  timerInterval: null,

  setCurrentTest: (test) => {
    const timeLeft = test ? (test.timeLimitMinutes || 30) * 60 : 0;
    set({ currentTest: test, answers: {}, timeLeft });
  },

  setAnswer: (questionId, option) => {
    set((state) => ({
      answers: { ...state.answers, [questionId]: option },
    }));
  },

  startTimer: (onExpire) => {
    const interval = setInterval(() => {
      const { timeLeft } = get();
      if (timeLeft <= 1) {
        clearInterval(interval);
        set({ timerInterval: null, timeLeft: 0 });
        onExpire?.();
      } else {
        set({ timeLeft: timeLeft - 1 });
      }
    }, 1000);
    set({ timerInterval: interval });
  },

  stopTimer: () => {
    const { timerInterval } = get();
    if (timerInterval) clearInterval(timerInterval);
    set({ timerInterval: null });
  },

  submitTest: async () => {
    const { currentTest, answers } = get();
    if (!currentTest) return;
    set({ isSubmitting: true });
    try {
      get().stopTimer();
      const { data } = await api.submitTest(currentTest.id, answers);
      set({ currentTest: null, answers: {}, isSubmitting: false });
      return data.result;
    } catch (err) {
      set({ isSubmitting: false });
      throw err;
    }
  },

  reset: () => {
    get().stopTimer();
    set({ currentTest: null, answers: {}, timeLeft: 0, isSubmitting: false });
  },
}));

export default useTestStore;
