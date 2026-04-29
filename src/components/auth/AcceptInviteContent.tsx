'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { SetPasswordForm } from '@/components/auth/SetPasswordForm';
import { authApi } from '@/lib/api/index';
import { toast } from '@/lib/toast';
import type { InviteErrorCode } from '@/types/api';

type FatalError = 'missing' | 'expired' | 'invalid';

const FATAL_COPY: Record<FatalError, string> = {
  missing: 'This invite link is invalid.',
  expired: 'This invite link has expired. Please contact your admin to be re-invited.',
  invalid: 'This invite link is invalid.',
};

export function AcceptInviteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [fatal, setFatal] = useState<FatalError | null>(token ? null : 'missing');

  if (fatal) {
    return (
      <div className="flex flex-col gap-4 text-center">
        <p className="text-sm text-slate-700">{FATAL_COPY[fatal]}</p>
        <Link
          href="/login"
          className="text-sm text-primary-600 hover:text-primary-700 hover:underline"
        >
          ← Back to login
        </Link>
      </div>
    );
  }

  return (
    <SetPasswordForm
      submitLabel="Set password"
      onSubmit={async (password) => {
        try {
          await authApi.acceptInvite({ token: token!, password });
          toast.success('Password set successfully. Please sign in.');
          router.replace('/login');
        } catch (err) {
          if (axios.isAxiosError(err)) {
            const status = err.response?.status;
            const code = err.response?.data?.error_code as
              | InviteErrorCode
              | undefined;
            if (code === 'INVITE_TOKEN_EXPIRED') {
              setFatal('expired');
              return;
            }
            if (code === 'INVALID_INVITE_TOKEN') {
              setFatal('invalid');
              return;
            }
            if (status === 429) {
              throw new Error('Too many attempts. Please wait and try again later.');
            }
            if (status === 422) {
              throw new Error('Password must be at least 8 characters');
            }
          }
          throw new Error('Something went wrong. Please try again.');
        }
      }}
    />
  );
}
