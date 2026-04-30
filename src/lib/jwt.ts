/**
 * JWT helpers — decode only (no signature verification).
 *
 * Used to read non-sensitive claims (e.g. `role`) for routing decisions on
 * both client and server. Authorization MUST be enforced by the backend —
 * decoded claims are a trust hint, not a source of truth.
 */

export interface JwtPayload {
  sub?: string;
  role?: string;
  type?: string;
  iat?: number;
  exp?: number;
  [key: string]: unknown;
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  if (typeof atob === 'function') {
    return atob(padded);
  }
  return Buffer.from(padded, 'base64').toString('utf-8');
}

export function decodeJwt<T extends JwtPayload = JwtPayload>(token: string): T | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(base64UrlDecode(parts[1])) as T;
  } catch {
    return null;
  }
}
