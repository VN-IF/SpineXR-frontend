'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const MIN_PASSWORD_LENGTH = 8;

interface SetPasswordFormProps {
  /** Button label, e.g. "Set new password" or "Set password". */
  submitLabel: string;
  /**
   * Submission callback. Throw `Error(message)` to display an inline error
   * underneath the submit button. Token-level fatal errors should be handled
   * by the parent (return without throwing and replace the form with an
   * error view).
   */
  onSubmit: (password: string) => Promise<void>;
}

export function SetPasswordForm({ submitLabel, onSubmit }: SetPasswordFormProps) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validate(): boolean {
    let ok = true;
    if (password.length < MIN_PASSWORD_LENGTH) {
      setPasswordError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      ok = false;
    } else {
      setPasswordError(null);
    }
    if (confirm !== password) {
      setConfirmError('Passwords do not match');
      ok = false;
    } else {
      setConfirmError(null);
    }
    return ok;
  }

  async function submit() {
    setSubmitError(null);
    if (!validate()) return;
    setSubmitting(true);
    try {
      await onSubmit(password);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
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
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        disabled={submitting}
        error={passwordError ?? undefined}
      />

      <Input
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        required
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        disabled={submitting}
        error={confirmError ?? undefined}
      />

      {submitError && (
        <p role="alert" className="text-sm text-status-danger">
          {submitError}
        </p>
      )}

      <Button type="submit" loading={submitting} size="lg" className="w-full">
        {submitting ? 'Saving…' : submitLabel}
      </Button>
    </form>
  );
}
