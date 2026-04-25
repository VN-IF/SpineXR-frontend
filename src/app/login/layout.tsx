import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Login | SpineXR',
  description: 'Login to your SpineXR account',
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      {children}
    </div>
  );
}
