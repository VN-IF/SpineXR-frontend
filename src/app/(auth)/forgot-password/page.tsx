import type { Metadata } from 'next';
import { RequestResetForm } from '@/components/auth/RequestResetForm';
import { Logo } from '@/components/ui/logo';

export const metadata: Metadata = {
  title: 'Forgot password | SpineXR',
};

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-8 rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
      <div className="flex flex-col items-center gap-2">
        <Logo size="md" />
        <p className="text-sm text-slate-500">
          Enter your email to receive reset instructions
        </p>
      </div>

      <RequestResetForm />
    </div>
  );
}
