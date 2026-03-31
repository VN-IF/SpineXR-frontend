export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastPayload {
  id: string;
  type: ToastType;
  message: string;
}

type Listener = (payload: ToastPayload) => void;

const listeners = new Set<Listener>();

function emit(type: ToastType, message: string): void {
  const payload: ToastPayload = {
    id: typeof crypto !== 'undefined' ? crypto.randomUUID() : String(Date.now() + Math.random()),
    type,
    message,
  };
  listeners.forEach((fn) => fn(payload));
}

export const toast = {
  success: (message: string) => emit('success', message),
  error: (message: string) => emit('error', message),
  warning: (message: string) => emit('warning', message),
  info: (message: string) => emit('info', message),

  /** Subscribe to toast events. Returns an unsubscribe function. */
  subscribe(fn: Listener): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
