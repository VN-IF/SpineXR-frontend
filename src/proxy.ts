import { NextResponse, type NextRequest } from 'next/server';

const REFRESH_COOKIE = 'spinexr_rt';
const PUBLIC_PATHS = ['/login', '/forgot-password', '/reset-password', '/accept-invite'];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasRefreshCookie = request.cookies.has(REFRESH_COOKIE);
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  // Already authed → don't let them sit on the login page
  if (isPublic && hasRefreshCookie && pathname === '/login') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Public route or already authed → pass through
  if (isPublic || hasRefreshCookie) {
    return NextResponse.next();
  }

  // Protected route, no auth → redirect with return path
  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('from', `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/|mockServiceWorker\\.js).*)'],
};
