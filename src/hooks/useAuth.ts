import { useShallow } from 'zustand/react/shallow';
import { useAuthStore } from '@/stores/auth-store';

/**
 * Public auth hook for consumer components.
 *
 * Internal actions (`bootstrap`, `refreshUser`) and the underlying store are
 * intentionally not re-exported — use `useAuthStore` directly only from
 * auth-infrastructure code (AuthBootstrap, etc.).
 */
export function useAuth() {
  return useAuthStore(
    useShallow((s) => ({
      user: s.user,
      isLoading: s.isLoading,
      login: s.login,
      logout: s.logout,
    })),
  );
}
