import { NextResponse, type NextRequest } from 'next/server';

const REFRESH_COOKIE = 'spinexr_rt';
const ROLE_COOKIE = 'spinexr_role';
// `/trial` is the public Phase-1 trial — reachable with no account at all.
// NOTE: never put '/' in this list. The match below uses `startsWith`, so '/'
// would match every route and make the entire site public, including /admin.
const PUBLIC_PATHS = [
  '/login',
  '/forgot-password',
  '/reset-password',
  '/accept-invite',
  '/trial',
];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasRefreshCookie = request.cookies.has(REFRESH_COOKIE);

  // Root: signed-in doctors land on their dashboard, everyone else on the
  // public trial. Decided at the edge so there's no client-side redirect flash.
  if (pathname === '/') {
    const target = hasRefreshCookie ? '/dashboard' : '/trial';
    return NextResponse.redirect(new URL(target, request.url));
  }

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
