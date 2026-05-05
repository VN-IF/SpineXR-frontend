import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeftIcon } from '@heroicons/react/20/solid';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { AdminNav } from '@/components/admin/AdminNav';

export const metadata: Metadata = {
  title: 'Admin | SpineXR',
};

// Note: role gating for `/admin/*` lives in `src/proxy.ts` — non-admins are
// redirected to /dashboard at the edge based on the `spinexr_role` cookie.
// The BE enforces 403 on `/v1/admin/*` as defense-in-depth (see api.ts
// interceptor for the redirect-on-403 behaviour).
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <div className="flex min-h-screen flex-col bg-slate-50">
        <DashboardHeader />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Back to dashboard
            </Link>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Admin
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage users and review audit logs
              </p>
            </div>
            <AdminNav />
            {children}
          </div>
        </main>
      </div>
    </RequireAuth>
  );
}
