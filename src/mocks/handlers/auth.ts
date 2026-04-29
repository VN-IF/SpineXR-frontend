import { http, HttpResponse } from 'msw';
import type { TokenResponse, UserOut } from '@/types/api';
import { decodeJwt } from '@/lib/jwt';
import { mockUser, mockAdminUser, MOCK_PASSWORD } from '../fixtures/users';
import { delay } from '../delay';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

const USERS_BY_ID: Record<string, UserOut> = {
  [mockUser.id]: mockUser,
  [mockAdminUser.id]: mockAdminUser,
};
const USERS_BY_EMAIL: Record<string, UserOut> = {
  [mockUser.email]: mockUser,
  [mockAdminUser.email]: mockAdminUser,
};

const REFRESH_TOKEN_PREFIX = 'mock-rt-';

// Issue a JWT-shaped access token whose payload mirrors the BE schema
// (sub, role, type, iat, exp). The signature segment is a placeholder —
// MSW only needs the payload to be decodable for client-side role sync.
function makeMockAccessToken(user: UserOut): string {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    sub: user.id,
    role: user.role,
    type: 'access',
    iat: now,
    exp: now + 30 * 60,
  };
  const encode = (obj: unknown): string =>
    btoa(JSON.stringify(obj))
      .replace(/=+$/, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  return `${encode(header)}.${encode(payload)}.mock-signature`;
}

// Encode the user id into the mock refresh token so the /refresh handler
// can identify the session statelessly. (Real BE uses opaque hex hashed
// in DB — we only need the lookup capability for the mock.)
function makeMockRefreshToken(user: UserOut): string {
  return `${REFRESH_TOKEN_PREFIX}${user.id}`;
}

function userFromBearer(authHeader: string | null): UserOut | null {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const payload = decodeJwt<{ sub?: string }>(authHeader.slice(7));
  return payload?.sub ? USERS_BY_ID[payload.sub] ?? null : null;
}

function userFromRefreshToken(token: string | undefined): UserOut | null {
  if (!token?.startsWith(REFRESH_TOKEN_PREFIX)) return null;
  return USERS_BY_ID[token.slice(REFRESH_TOKEN_PREFIX.length)] ?? null;
}

export const authHandlers = [
  http.post(`${BASE}/v1/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string };
    await delay(500);

    if (body.password !== MOCK_PASSWORD) {
      return HttpResponse.json({ detail: 'Invalid credentials' }, { status: 401 });
    }

    const user = body.email ? USERS_BY_EMAIL[body.email] : null;
    if (!user) {
      return HttpResponse.json({ detail: 'User not found' }, { status: 401 });
    }

    const response: TokenResponse = {
      access_token: makeMockAccessToken(user),
      refresh_token: makeMockRefreshToken(user),
      token_type: 'bearer',
    };
    return HttpResponse.json(response);
  }),

  http.get(`${BASE}/v1/auth/me`, async ({ request }) => {
    await delay(200);
    const user = userFromBearer(request.headers.get('Authorization'));
    if (!user) {
      return HttpResponse.json({ detail: 'Unauthorized' }, { status: 401 });
    }
    return HttpResponse.json(user);
  }),

  http.post(`${BASE}/v1/auth/refresh`, async ({ request }) => {
    await delay(300);
    const body = (await request.json()) as { refresh_token?: string };
    const user = userFromRefreshToken(body.refresh_token);
    if (!user) {
      return HttpResponse.json({ detail: 'Invalid refresh token' }, { status: 401 });
    }
    const response: TokenResponse = {
      access_token: makeMockAccessToken(user),
      refresh_token: makeMockRefreshToken(user),
      token_type: 'bearer',
    };
    return HttpResponse.json(response);
  }),

  http.post(`${BASE}/v1/auth/password-reset/request`, async ({ request }) => {
    await delay(500);
    const body = (await request.json()) as { email?: string };

    if (!body.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email)) {
      return HttpResponse.json({ detail: 'Invalid email' }, { status: 422 });
    }

    // Always return 200 to prevent enumeration
    return HttpResponse.json({ message: 'If the email exists, an email will be sent with instructions.' });
  }),

  http.post(`${BASE}/v1/auth/password-reset/confirm`, async ({ request }) => {
    await delay(500);
    const body = (await request.json()) as { token?: string; new_password?: string };

    if (!body.token || !body.new_password || body.new_password.length < 8) {
      return HttpResponse.json({ detail: 'Invalid input' }, { status: 422 });
    }

    if (body.token === 'expired-token') {
      return HttpResponse.json(
        { error_code: 'RESET_TOKEN_EXPIRED', message: 'Token has expired.' },
        { status: 400 }
      );
    }

    if (body.token === 'invalid-token') {
      return HttpResponse.json(
        { error_code: 'INVALID_RESET_TOKEN', message: 'Token is invalid.' },
        { status: 400 }
      );
    }

    if (body.token === 'rate-limit-token') {
      return HttpResponse.json({ detail: 'Too many requests' }, { status: 429 });
    }

    return HttpResponse.json({ message: 'Password reset successfully.' });
  }),

  http.post(`${BASE}/v1/auth/invite/accept`, async ({ request }) => {
    await delay(500);
    const body = (await request.json()) as { token?: string; password?: string };

    if (!body.token || !body.password || body.password.length < 8) {
      return HttpResponse.json({ detail: 'Invalid input' }, { status: 422 });
    }

    if (body.token === 'expired-invite') {
      return HttpResponse.json(
        { error_code: 'INVITE_TOKEN_EXPIRED', message: 'Invite link has expired.' },
        { status: 400 },
      );
    }

    if (body.token === 'invalid-invite') {
      return HttpResponse.json(
        { error_code: 'INVALID_INVITE_TOKEN', message: 'Invite link is invalid.' },
        { status: 400 },
      );
    }

    if (body.token === 'rate-limit-invite') {
      return HttpResponse.json({ detail: 'Too many requests' }, { status: 429 });
    }

    return HttpResponse.json({ message: 'Password set successfully.' });
  }),
];
