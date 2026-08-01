import type { Metadata } from 'next';
import { TrialHeader } from '@/components/trial/TrialHeader';

export const metadata: Metadata = {
  title: 'Trial | SpineXR',
  description: 'Phase-1 doctor trial — AI-assisted spine X-ray screening',
};

// PUBLIC route — deliberately NOT wrapped in RequireAuth. Anyone can run the
// trial without an account; the header offers a login entry point into the
// main app. See PUBLIC_PATHS in src/proxy.ts.
export default function TrialLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <TrialHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
