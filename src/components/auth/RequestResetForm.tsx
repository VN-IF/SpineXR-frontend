'use client';

import { useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authApi } from '@/lib/api/index';

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function RequestResetForm() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function submit() {
    setSubmitError(null);
    setEmailError(null);
    const normalised = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalised)) {
      setEmailError('Please enter a valid email address');
      return;
    }
    setSubmitting(true);
    try {
      await authApi.requestPasswordReset({ email: normalised });
      setSubmitted(true);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 429) {
        setSubmitError('Too many attempts. Please wait and try again later.');
      } else {
        setSubmitError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col gap-4 text-center">
        <p className="text-sm text-slate-700">
          If the email exists, you will receive password reset instructions shortly.
        </p>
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
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className="flex flex-col gap-4"
      noValidate
    >
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={submitting}
        error={emailError ?? undefined}
      />

      {submitError && (
        <p role="alert" className="text-sm text-status-danger">
          {submitError}
        </p>
      )}

      <Button type="submit" loading={submitting} size="lg" className="w-full">
        {submitting ? 'Sending…' : 'Send reset instructions'}
      </Button>

      <div className="text-center">
        <Link
          href="/login"
          className="text-sm text-primary-600 hover:text-primary-700 hover:underline"
        >
          ← Back to login
        </Link>
      </div>
    </form>
  );
}
