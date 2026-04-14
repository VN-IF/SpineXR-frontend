'use client';

import { useRouter } from 'next/navigation';
import { ArrowRightStartOnRectangleIcon } from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { clearAccessToken, clearRefreshToken } from '@/lib/auth';
import type { UserOut } from '@/types/api';

interface DashboardHeaderProps {
  user: UserOut | null;
}

export function DashboardHeader({ user }: DashboardHeaderProps) {
  const router = useRouter();

  async function handleLogout() {
    clearAccessToken();
    await clearRefreshToken();
    router.push('/login');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-600">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5 text-white"
              aria-hidden="true"
            >
              <path
                d="M12 2L4 6v12l8 4 8-4V6l-8-4z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M12 8v8M8 10l4-2 4 2"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            Spine<span className="text-primary-600">XR</span>
          </span>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-4">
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
            Đăng xuất
          </Button>
        </div>
      </div>
    </header>
  );
}
