import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Forgot password | SpineXR',
};

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Forgot password
        </h1>
        <p className="text-sm text-slate-600">
          Coming soon. Please contact your administrator to reset your password.
        </p>
        <Link
          href="/login"
          className="text-sm text-primary-600 hover:text-primary-700 hover:underline"
        >
          ← Back to login
        </Link>
      </div>
    </div>
  );
}
