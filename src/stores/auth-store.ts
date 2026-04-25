import { create } from 'zustand';
import { authApi } from '@/lib/api/index';
import {
  clearAccessToken,
  clearRefreshToken,
  getAccessToken,
  setAccessToken,
  setRefreshToken,
} from '@/lib/auth';
import type { UserOut } from '@/types/api';

interface AuthState {
  user: UserOut | null;
  isLoading: boolean;
  isBootstrapped: boolean;
}

interface AuthActions {
  bootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState & AuthActions>((set, get) => ({
  user: null,
  isLoading: true,
  isBootstrapped: false,

  bootstrap: async () => {
    if (get().isBootstrapped) return;
    const token = getAccessToken();
    if (!token) {
      set({ isLoading: false, isBootstrapped: true });
      return;
    }
    try {
      const user = await authApi.getMe();
      set({ user, isLoading: false, isBootstrapped: true });
    } catch {
      // Stale token — interceptor will have tried refresh; if we land here, both failed.
      clearAccessToken();
      set({ user: null, isLoading: false, isBootstrapped: true });
    }
  },

  login: async (email, password) => {
    const tokens = await authApi.login({ email, password });
    setAccessToken(tokens.access_token);
    await setRefreshToken(tokens.refresh_token);
    const user = await authApi.getMe();
    set({ user, isLoading: false, isBootstrapped: true });
  },

  logout: async () => {
    clearAccessToken();
    try {
      await clearRefreshToken();
    } catch {
      // best-effort — local state is already cleared
    }
    set({ user: null });
  },

  refreshUser: async () => {
    const user = await authApi.getMe();
    set({ user });
  },
}));
