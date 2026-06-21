import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User, AuthTokens } from '../types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isHydrated: boolean;
  setSession: (user: User, tokens: AuthTokens) => Promise<void>;
  setAccessToken: (accessToken: string) => void;
  clearSession: () => Promise<void>;
  hydrate: () => Promise<void>;
}

const STORAGE_KEY = 'zerodrop:auth';

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isHydrated: false,

  setSession: async (user, tokens) => {
    set({ user, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ user, ...tokens }));
  },

  setAccessToken: (accessToken) => {
    set({ accessToken });
    const current = get();
    if (current.user && current.refreshToken) {
      AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ user: current.user, accessToken, refreshToken: current.refreshToken })
      ).catch(() => undefined);
    }
  },

  clearSession: async () => {
    set({ user: null, accessToken: null, refreshToken: null });
    await AsyncStorage.removeItem(STORAGE_KEY);
  },

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const { user, accessToken, refreshToken } = JSON.parse(raw);
        set({ user, accessToken, refreshToken });
      }
    } finally {
      set({ isHydrated: true });
    }
  },
}));
