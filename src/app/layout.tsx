import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { AuthBootstrap } from '@/components/auth/AuthBootstrap';
import { ToastContainer } from '@/components/ui/toast';
import { MSWProvider } from '@/mocks/MSWProvider';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SpineXR',
  description: 'Clinical decision support for spine X-ray analysis',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <MSWProvider>
          <AuthBootstrap />
          {children}
        </MSWProvider>
        <ToastContainer />
      </body>
    </html>
  );
}
