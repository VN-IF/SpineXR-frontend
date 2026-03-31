import { cookies } from 'next/headers';

const REFRESH_COOKIE = 'spinexr_rt';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days — matches backend REFRESH_TOKEN_EXPIRE_DAYS

// POST /api/auth/token — store the refresh token in an httpOnly cookie
export async function POST(request: Request) {
  const { token } = (await request.json()) as { token: string };
  const cookieStore = await cookies();
  cookieStore.set(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: COOKIE_MAX_AGE,
  });
  return Response.json({ ok: true });
}

// GET /api/auth/token — read the refresh token (used by api.ts interceptor)
export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(REFRESH_COOKIE)?.value ?? null;
  return Response.json({ token });
}

// DELETE /api/auth/token — clear the refresh token on logout
export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(REFRESH_COOKIE);
  return Response.json({ ok: true });
}
