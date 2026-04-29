'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/lib/toast';
import type { UserRole } from '@/types/api';

interface RequireRoleProps {
  role: UserRole;
  children: React.ReactNode;
}

// Role-based gate. Builds on top of <RequireAuth>: assumes a user exists by the
// time we reach here, so we only check the role. Role lives on the user object,
// not on a cookie, so this check has to happen client-side.
export function RequireRole({ role, children }: RequireRoleProps) {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  const allowed = !!user && user.role === role;

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role !== role) {
      toast.error('You do not have permission to access this page.');
      router.replace('/dashboard');
    }
  }, [isLoading, user, role, router]);

  if (isLoading || !allowed) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return <>{children}</>;
}
