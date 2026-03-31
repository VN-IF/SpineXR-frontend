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
 */

const SESSION_KEY = 'spinexr_at';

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

// ── Helpers ───────────────────────────────────────────────────────────────────

export function isAuthenticated(): boolean {
  return getAccessToken() !== null;
}
