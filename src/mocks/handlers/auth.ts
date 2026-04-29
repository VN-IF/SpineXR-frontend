import { http, HttpResponse } from 'msw';
import type { TokenResponse, UserOut } from '@/types/api';
import { mockUser, MOCK_PASSWORD } from '../fixtures/users';
import { delay } from '../delay';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

// In-memory "current user" (swapped when admin logs in)
let currentUser: UserOut = mockUser;

export const authHandlers = [
  http.post(`${BASE}/v1/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string };
    await delay(500);

    if (body.password !== MOCK_PASSWORD) {
      return HttpResponse.json({ detail: 'Invalid credentials' }, { status: 401 });
    }

    if (body.email === 'admin@spinexr.com') {
      currentUser = { ...mockUser, id: 'user-2', email: 'admin@spinexr.com', full_name: 'Admin User', role: 'admin' };
    } else if (body.email === mockUser.email) {
      currentUser = mockUser;
    } else {
      return HttpResponse.json({ detail: 'User not found' }, { status: 401 });
    }

    const response: TokenResponse = {
      access_token: 'mock-access-token',
      refresh_token: 'mock-refresh-token',
      token_type: 'bearer',
    };
    return HttpResponse.json(response);
  }),

  http.get(`${BASE}/v1/auth/me`, async () => {
    await delay(200);
    return HttpResponse.json(currentUser);
  }),

  http.post(`${BASE}/v1/auth/refresh`, async () => {
    await delay(300);
    const response: TokenResponse = {
      access_token: 'mock-access-token-refreshed',
      refresh_token: 'mock-refresh-token-refreshed',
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
