'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const PATIENT_CODE_MAX = 50;
const NOTES_MAX = 5000;

interface Step1Props {
  initial: { patient_code: string; notes: string };
  onCancel: () => void;
  onNext: (values: { patient_code: string; notes: string }) => void;
}

export function Step1CaseInfo({ initial, onCancel, onNext }: Step1Props) {
  const [patientCode, setPatientCode] = useState(initial.patient_code);
  const [notes, setNotes] = useState(initial.notes);
  const [error, setError] = useState<string | null>(null);

  function validate(): string | null {
    const trimmed = patientCode.trim();
    if (!trimmed) return 'Patient code is required.';
    if (trimmed.length > PATIENT_CODE_MAX) {
      return `Patient code must be at most ${PATIENT_CODE_MAX} characters.`;
    }
    return null;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    onNext({ patient_code: patientCode.trim(), notes: notes.trim() });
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
            maxLength={NOTES_MAX}
            onChange={(e) => setNotes(e.target.value)}
            rows={5}
            placeholder="Clinical context, suspected pathology, referring department..."
            className="w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
          />
          <p className="self-end text-xs text-slate-400">
            {notes.length}/{NOTES_MAX}
          </p>
        </div>

        <div className="flex justify-between gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Next
          </Button>
        </div>
      </form>
    </Card>
  );
}
