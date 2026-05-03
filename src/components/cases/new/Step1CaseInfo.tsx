'use client';

import { useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { casesApi } from '@/lib/api/index';
import { toast } from '@/lib/toast';

const PATIENT_CODE_MAX = 50;

interface Step1Props {
  initial: { patient_code: string; notes: string };
  onCreated: (caseId: string, values: { patient_code: string; notes: string }) => void;
}

export function Step1CaseInfo({ initial, onCreated }: Step1Props) {
  const [patientCode, setPatientCode] = useState(initial.patient_code);
  const [notes, setNotes] = useState(initial.notes);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validate(): string | null {
    const trimmed = patientCode.trim();
    if (!trimmed) return 'Patient code is required.';
    if (trimmed.length > PATIENT_CODE_MAX) {
      return `Patient code must be at most ${PATIENT_CODE_MAX} characters.`;
    }
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const created = await casesApi.createCase({
        patient_code: patientCode.trim(),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      onCreated(created.id, { patient_code: patientCode.trim(), notes });
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        setError('A case with this patient code already exists.');
      } else {
        toast.error('Failed to create case. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          id="patient-code"
          label="Patient code"
          required
          maxLength={PATIENT_CODE_MAX}
          value={patientCode}
          onChange={(e) => setPatientCode(e.target.value)}
          error={error ?? undefined}
          helperText={`${patientCode.length}/${PATIENT_CODE_MAX}`}
          placeholder="e.g. PT-026"
          autoFocus
        />

        <div className="flex flex-col gap-1">
          <label htmlFor="case-notes" className="text-sm font-medium text-slate-700">
            Notes <span className="text-slate-400">(optional)</span>
          </label>
          <textarea
            id="case-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={5}
            placeholder="Clinical context, suspected pathology, referring department..."
            className="w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={submitting}>
            Next
          </Button>
        </div>
      </form>
    </Card>
  );
}
