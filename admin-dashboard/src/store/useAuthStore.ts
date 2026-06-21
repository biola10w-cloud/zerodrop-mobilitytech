import { create } from 'zustand';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  setSession: (user: User, accessToken: string, refreshToken: string) => void;
  setAccessToken: (accessToken: string) => void;
  clearSession: () => void;
}

const STORAGE_KEY = 'zerodrop-admin:auth';

function loadInitialState(): Pick<AuthState, 'user' | 'accessToken' | 'refreshToken'> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { user: null, accessToken: null, refreshToken: null };
    return JSON.parse(raw);
  } catch {
    return { user: null, accessToken: null, refreshToken: null };
  }
}

function persist(state: Pick<AuthState, 'user' | 'accessToken' | 'refreshToken'>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export const useAuthStore = create<AuthState>((set, get) => ({
  ...loadInitialState(),

  setSession: (user, accessToken, refreshToken) => {
    set({ user, accessToken, refreshToken });
    persist({ user, accessToken, refreshToken });
  },

  setAccessToken: (accessToken) => {
    set({ accessToken });
    const { user, refreshToken } = get();
    persist({ user, accessToken, refreshToken });
  },

  clearSession: () => {
    set({ user: null, accessToken: null, refreshToken: null });
    localStorage.removeItem(STORAGE_KEY);
  },
}));
