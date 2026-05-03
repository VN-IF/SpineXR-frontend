import { RequireAuth } from '@/components/auth/RequireAuth';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';

export default function CasesLayout({ children }: { children: React.ReactNode }) {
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
