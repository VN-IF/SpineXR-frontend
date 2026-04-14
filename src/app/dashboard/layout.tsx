import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { authApi } from '@/lib/api/index';

export const metadata: Metadata = {
  title: 'Dashboard | SpineXR',
  description: 'Quản lý danh sách cases chẩn đoán X-quang cột sống',
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Fetch the current user server-side so the header can show their name
  // immediately without an extra client-round-trip.
  let user = null;
  try {
    user = await authApi.getMe();
  } catch {
    // If the token is stale the Axios interceptor will redirect to /login;
    // we just render without a user name as a safe fallback.
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Suspense fallback={<div className="h-16 border-b border-slate-200 bg-white" />}>
        <DashboardHeader user={user} />
      </Suspense>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
