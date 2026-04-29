import { NextResponse, type NextRequest } from 'next/server';

const REFRESH_COOKIE = 'spinexr_rt';
const ROLE_COOKIE = 'spinexr_role';
const PUBLIC_PATHS = ['/login', '/forgot-password', '/reset-password', '/accept-invite'];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasRefreshCookie = request.cookies.has(REFRESH_COOKIE);
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  // Already authed → don't let them sit on the login page
  if (isPublic && hasRefreshCookie && pathname === '/login') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Public route → pass through
  if (isPublic) {
    return NextResponse.next();
  }

  // Protected route, no auth → redirect with return path
  if (!hasRefreshCookie) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  // Admin gate — role cookie mirrors the access token's `role` claim.
  // The BE remains the authority (returns 403 on mismatch); this gate
  // is for routing UX so non-admins don't load admin pages.
  if (pathname.startsWith('/admin')) {
    const role = request.cookies.get(ROLE_COOKIE)?.value;
    if (role !== 'admin') {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/|mockServiceWorker\\.js).*)'],
};
