'use client';

import { useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { adminApi } from '@/lib/api/index';
import { toast } from '@/lib/toast';
import type { AdminUserErrorCode } from '@/types/api';

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

interface InviteUserModalProps {
  open: boolean;
  onClose: () => void;
  onInvited: () => void;
}

export function InviteUserModal({ open, onClose, onInvited }: InviteUserModalProps) {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [fullNameError, setFullNameError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function reset() {
    setEmail('');
    setFullName('');
    setEmailError(null);
    setFullNameError(null);
    setSubmitError(null);
    setSubmitting(false);
  }

  function handleClose() {
    if (submitting) return;
    reset();
    onClose();
  }

  async function submit() {
    setEmailError(null);
    setFullNameError(null);
    setSubmitError(null);

    const normalisedEmail = email.trim().toLowerCase();
    const normalisedName = fullName.trim();

    let ok = true;
    if (!EMAIL_PATTERN.test(normalisedEmail)) {
      setEmailError('Please enter a valid email address');
      ok = false;
    }
    if (!normalisedName) {
      setFullNameError('Please enter the full name');
      ok = false;
    }
    if (!ok) return;

    setSubmitting(true);
    try {
      await adminApi.inviteUser({ email: normalisedEmail, full_name: normalisedName });
      toast.success(`Invite email sent to ${normalisedEmail}`);
      reset();
      onInvited();
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;
        const code = err.response?.data?.error_code as AdminUserErrorCode | undefined;
        if (status === 409 && code === 'EMAIL_TAKEN') {
          setEmailError('This email is already in use.');
          return;
        }
        if (status === 429) {
          setSubmitError('Too many invites sent. Please wait and try again later.');
          return;
        }
        if (status === 422) {
          setSubmitError('Invalid email or full name.');
          return;
        }
      }
      setSubmitError('Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Invite user"
      description="They will receive an email with a link to set their password."
    >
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

        <Input
          label="Full name"
          type="text"
          autoComplete="name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          disabled={submitting}
          error={fullNameError ?? undefined}
        />

        {submitError && (
          <p role="alert" className="text-sm text-status-danger">
            {submitError}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {submitting ? 'Sending…' : 'Send invite'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
