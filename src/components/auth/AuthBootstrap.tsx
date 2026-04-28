'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';

const PUBLIC_PATHS = ['/login', '/forgot-password', '/reset-password', '/accept-invite'];

export function AuthBootstrap() {
  const bootstrap = useAuthStore((s) => s.bootstrap);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    function handleExpired() {
      useAuthStore.setState({ user: null });
      const isPublic = PUBLIC_PATHS.some(
        (p) => pathname === p || pathname.startsWith(`${p}/`),
      );
      if (!isPublic) {
        router.replace(`/login?from=${encodeURIComponent(pathname)}`);
      }
    }
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, [router, pathname]);

  return null;
}
