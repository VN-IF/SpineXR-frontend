import type { Metadata } from 'next';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';

export const metadata: Metadata = {
  title: 'Dashboard | SpineXR',
  description: 'All your spine X-ray analysis cases',
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth>
      <div className="flex min-h-screen flex-col bg-slate-50">
        <DashboardHeader />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </RequireAuth>
  );
}
