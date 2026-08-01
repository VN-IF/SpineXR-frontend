'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRightOnRectangleIcon,
  ArrowRightStartOnRectangleIcon,
  Squares2X2Icon,
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/logo';
import { useAuth } from '@/hooks/useAuth';

// Header for the PUBLIC trial page. Unlike DashboardHeader this must render for
// visitors with no account: anonymous users get a "Log in" call-to-action, and
// signed-in doctors get a way back into the main app.
//
// Labels are English to match the rest of the app chrome (dashboard/admin) even
// though the trial body itself is localised — the header sits outside the
// workspace and has no access to its language selection.

export function TrialHeader() {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();

  async function handleLogout() {
    await logout();
    router.replace('/trial');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/trial" aria-label="SpineXR trial">
          <Logo size="sm" />
        </Link>

        <div className="flex items-center gap-3">
          {/* Render nothing auth-related until bootstrap settles, so the button
              doesn't flip from "Log in" to the signed-in state on every load. */}
          {isLoading ? null : user ? (
            <>
              <Link href="/dashboard">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Squares2X2Icon className="h-4 w-4" />}
                >
                  Dashboard
                </Button>
              </Link>

              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-xs font-semibold text-primary-700">
                  {(user.full_name ?? user.email).charAt(0).toUpperCase()}
                </div>
                <span className="text-sm font-medium text-slate-700">
                  {user.full_name ?? user.email}
                </span>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                leftIcon={<ArrowRightStartOnRectangleIcon className="h-4 w-4" />}
              >
                Logout
              </Button>
            </>
          ) : (
            <Link href="/login">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<ArrowRightOnRectangleIcon className="h-4 w-4" />}
              >
                Log in
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
