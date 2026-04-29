import type { Metadata } from 'next';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { RequireRole } from '@/components/auth/RequireRole';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { AdminNav } from '@/components/admin/AdminNav';

export const metadata: Metadata = {
  title: 'Admin | SpineXR',
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <RequireRole role="admin">
        <div className="flex min-h-screen flex-col bg-slate-50">
          <DashboardHeader />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-6">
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
      </RequireRole>
    </RequireAuth>
  );
}
