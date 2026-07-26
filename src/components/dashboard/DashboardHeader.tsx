'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRightStartOnRectangleIcon,
  BeakerIcon,
  Cog6ToothIcon,
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/logo';
import { useAuth } from '@/hooks/useAuth';

export function DashboardHeader() {
  const router = useRouter();
  const { user, logout } = useAuth();

  async function handleLogout() {
    await logout();
    router.replace('/login');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo size="sm" />

        {/* Right side */}
        <div className="flex items-center gap-4">
          <Link href="/trial">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<BeakerIcon className="h-4 w-4" />}
            >
              Trial
            </Button>
          </Link>

          {user?.role === 'admin' && (
            <Link href="/admin">
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Cog6ToothIcon className="h-4 w-4" />}
              >
                Admin
              </Button>
            </Link>
          )}

          {user && (
            <div className="hidden items-center gap-2 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-xs font-semibold text-primary-700">
                {(user.full_name ?? user.email).charAt(0).toUpperCase()}
              </div>
              <span className="text-sm font-medium text-slate-700">
                {user.full_name ?? user.email}
              </span>
            </div>
          )}

          <Button
            id="logout-btn"
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            leftIcon={<ArrowRightStartOnRectangleIcon className="h-4 w-4" />}
          >
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}
