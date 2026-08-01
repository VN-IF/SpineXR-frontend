import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';
import {
  clearAccessToken,
  clearRefreshToken,
  getAccessToken,
  setAccessToken,
  setRefreshToken,
} from './auth';
import { toast } from './toast';

const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach Bearer token ──────────────────────────────────

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor: handle 401 with silent token refresh ────────────────

type QueueEntry = {
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
};

let isRefreshing = false;
let failedQueue: QueueEntry[] = [];

function processQueue(error: unknown, token: string | null): void {
  for (const entry of failedQueue) {
    if (error) {
      entry.reject(error);
    } else {
      entry.resolve(token as string);
    }
  }
  failedQueue = [];
}

// Extend AxiosRequestConfig to track retry attempts
interface RetryableRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as RetryableRequestConfig;

    // Network error (no response at all)
    if (!error.response) {
      toast.error('No network connection');
      return Promise.reject(error);
    }

    const status: number = error.response.status;

    if (status === 403) {
      toast.error('You do not have permission to access this page.');
      if (
        typeof window !== 'undefined' &&
        originalRequest.url?.includes('/v1/admin/')
      ) {
        window.location.assign('/dashboard');
      }
      return Promise.reject(error);
    }

    if (status >= 500) {
      toast.error('Server error, please try again');
      return Promise.reject(error);
    }

    // `/v1/trial/*` is the public trial — callers there may legitimately have no
    // session. Never run the refresh/`auth:expired` dance for them, or an
    // anonymous visitor would be bounced to /login mid-flow.
    if (
      status !== 401 ||
      originalRequest._retry ||
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/v1/trial/')
    ) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      // Queue this request until the in-flight refresh completes
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers = {
          ...originalRequest.headers,
          Authorization: `Bearer ${token}`,
        };
        return api(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // Read the refresh token from the httpOnly cookie via our server route.
      // Using plain fetch (not axios) so this call bypasses the Axios interceptors.
      const { token: refreshToken } = (await fetch('/api/auth/token').then((r) =>
        r.json()
      )) as { token: string | null };

      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const { data } = await axios.post<{
        access_token: string;
        refresh_token: string;
      }>(`${process.env.NEXT_PUBLIC_API_URL}/v1/auth/refresh`, {
        refresh_token: refreshToken,
      });

      setAccessToken(data.access_token);
      await setRefreshToken(data.refresh_token);

      processQueue(null, data.access_token);

      originalRequest.headers = {
        ...originalRequest.headers,
        Authorization: `Bearer ${data.access_token}`,
      };
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      clearAccessToken();
      // Also clear the httpOnly refresh cookie so the proxy doesn't keep
      // treating the user as "logged in" and bouncing them between /login
      // and /dashboard.
      try {
        await clearRefreshToken();
      } catch {
        // best-effort
      }
      if (typeof window !== 'undefined') {
        // Soft-redirect via a custom event so the React tree (and Zustand state)
        // survives. AuthBootstrap listens and calls router.replace('/login').
        window.dispatchEvent(new CustomEvent('auth:expired'));
      }
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

// ── Typed helper functions ────────────────────────────────────────────────────

export function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  return api.get<T>(url, config).then((r) => r.data);
}

export function post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  return api.post<T>(url, data, config).then((r) => r.data);
}

export function put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  return api.put<T>(url, data, config).then((r) => r.data);
}

export function patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  return api.patch<T>(url, data, config).then((r) => r.data);
}

// Named "del" to avoid collision with the JS reserved word "delete"
export function del<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  return api.delete<T>(url, config).then((r) => r.data);
}

export default api;
