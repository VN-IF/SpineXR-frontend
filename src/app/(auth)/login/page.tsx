import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/LoginForm';
import { Logo } from '@/components/ui/logo';

export const metadata: Metadata = {
  title: 'Login | SpineXR',
  description: 'Login to your SpineXR account',
};

export default function LoginPage() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-8 rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
      <div className="flex flex-col items-center gap-2">
        <Logo size="md" />
        <p className="text-sm text-slate-500">Sign in to your account</p>
      </div>

      <LoginForm />
    </div>
  );
}
