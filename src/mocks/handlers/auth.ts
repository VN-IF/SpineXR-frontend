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
];
