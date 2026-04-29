/**
 * Token management for SpineXR.
 *
 * Access token  → module-level variable (cleared on unload) + sessionStorage
 *                 fallback so the user survives a tab reload without re-login.
 *                 NEVER stored in localStorage (XSS risk).
 *
 * Refresh token → httpOnly cookie only, managed server-side via the
 *                 /api/auth/token Next.js Route Handler. JavaScript cannot
 *                 read or steal it.
 *
 * Role cookie   → non-httpOnly cookie mirroring the access token's `role`
 *                 claim. Used by the proxy to gate `/admin/*` paths without
 *                 a server-to-BE round trip. It is a routing convenience —
 *                 the backend remains the authoritative source of role
 *                 enforcement (returns 403 on mismatch). See AGENTS.md.
 */

import { decodeJwt } from './jwt';

const SESSION_KEY = 'spinexr_at';
const ROLE_COOKIE = 'spinexr_role';
// Match the refresh-token cookie lifetime so role doesn't drop out
// while the session is still valid (access tokens expire every ~30 min,
// but the proxy needs the role for the entire session window).
const ROLE_COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

// In-memory store — cleared when the JS context is destroyed (tab close, etc.)
let _accessToken: string | null = null;

// ── Access token ──────────────────────────────────────────────────────────────

export function setAccessToken(token: string): void {
  _accessToken = token;
  try {
    sessionStorage.setItem(SESSION_KEY, token);
  } catch {
    // sessionStorage unavailable (SSR context or private browsing) — memory only
  }
  syncRoleCookie(token);
}

export function getAccessToken(): string | null {
  if (_accessToken) return _accessToken;

  // Hydrate from sessionStorage after a tab reload
  try {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (stored) {
      _accessToken = stored;
    }
  } catch {
    // ignore
  }

  return _accessToken;
}

export function clearAccessToken(): void {
  _accessToken = null;
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
  clearRoleCookie();
}

// ── Refresh token (httpOnly cookie via server route) ──────────────────────────

export async function setRefreshToken(token: string): Promise<void> {
  await fetch('/api/auth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
}

export async function clearRefreshToken(): Promise<void> {
  await fetch('/api/auth/token', { method: 'DELETE' });
}

// ── Role cookie (non-httpOnly, client-managed) ────────────────────────────────

function syncRoleCookie(accessToken: string): void {
  if (typeof document === 'undefined') return;
  const payload = decodeJwt<{ role?: string }>(accessToken);
  if (!payload?.role) return;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  document.cookie =
    `${ROLE_COOKIE}=${encodeURIComponent(payload.role)};` +
    ` Path=/; Max-Age=${ROLE_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
}

function clearRoleCookie(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${ROLE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export function isAuthenticated(): boolean {
  return getAccessToken() !== null;
}
