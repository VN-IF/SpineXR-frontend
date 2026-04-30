import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AcceptInviteContent } from '@/components/auth/AcceptInviteContent';
import { Logo } from '@/components/ui/logo';
import { Spinner } from '@/components/ui/spinner';

export const metadata: Metadata = {
  title: 'Accept invite | SpineXR',
};

export default function AcceptInvitePage() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-8 rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
      <div className="flex flex-col items-center gap-2">
        <Logo size="md" />
        <p className="text-sm text-slate-500">Choose a password to activate your account</p>
      </div>

      <Suspense
        fallback={
          <div className="flex justify-center py-4">
            <Spinner size="md" />
          </div>
        }
      >
        <AcceptInviteContent />
      </Suspense>
    </div>
  );
}
