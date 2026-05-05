'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckCircleIcon, ExclamationCircleIcon } from '@heroicons/react/20/solid';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { casesApi } from '@/lib/api/index';

const SAVE_DEBOUNCE_MS = 2000;
const SAVED_HINT_TTL_MS = 2500;

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface CaseNotesEditorProps {
  caseId: string;
  initialNotes: string | null;
  onSaved?: (notes: string) => void;
}

export function CaseNotesEditor({ caseId, initialNotes, onSaved }: CaseNotesEditorProps) {
  const [value, setValue] = useState(initialNotes ?? '');
  const [saveState, setSaveState] = useState<SaveState>('idle');

  // Tracks the value on the server so we know whether the next save is needed.
  const lastSavedRef = useRef(initialNotes ?? '');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Auto-fade the "Saved" badge back to idle so it does not linger forever.
  const savedHideRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef(false);
  // Marks the editor as torn down so a save started before unmount cannot
  // call setState (avoids the React unmounted-update warning).
  const aliveRef = useRef(true);

  // Reset state if the parent swaps cases or pushes external notes changes.
  // Skip when the incoming value already matches what we just saved, otherwise
  // our own onSaved callback would round-trip and overwrite the 'saved' badge.
  useEffect(() => {
    const incoming = initialNotes ?? '';
    if (incoming === lastSavedRef.current) return;
    setValue(incoming);
    lastSavedRef.current = incoming;
    setSaveState('idle');
  }, [initialNotes, caseId]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
      if (savedHideRef.current) clearTimeout(savedHideRef.current);
    };
  }, []);

  function scheduleSave(next: string) {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => void runSave(next), SAVE_DEBOUNCE_MS);
  }

  async function runSave(next: string) {
    if (inFlightRef.current) {
      // Another save is in-flight; reschedule with the latest text.
      scheduleSave(next);
      return;
    }
    if (next === lastSavedRef.current) {
      setSaveState('idle');
      return;
    }
    inFlightRef.current = true;
    setSaveState('saving');
    if (savedHideRef.current) clearTimeout(savedHideRef.current);
    try {
      await casesApi.updateCase(caseId, { notes: next });
      if (!aliveRef.current) return;
      lastSavedRef.current = next;
      onSaved?.(next);
      setSaveState('saved');
      savedHideRef.current = setTimeout(() => {
        if (aliveRef.current) setSaveState('idle');
      }, SAVED_HINT_TTL_MS);
    } catch {
      if (!aliveRef.current) return;
      setSaveState('error');
    } finally {
      inFlightRef.current = false;
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const next = e.target.value;
    setValue(next);
    if (next === lastSavedRef.current) {
      // Reverted to last saved value — cancel any pending save.
      if (timerRef.current) clearTimeout(timerRef.current);
      if (savedHideRef.current) clearTimeout(savedHideRef.current);
      setSaveState('idle');
      return;
    }
    // Cancel any pending "Saved → idle" fade from a previous save so it
    // cannot fire mid-typing and flash the idle hint over our 'saving' state.
    if (savedHideRef.current) clearTimeout(savedHideRef.current);
    setSaveState('saving');
    scheduleSave(next);
  }

  function retryNow() {
    void runSave(value);
  }

  return (
    <Card className="p-4 sm:p-6">
      <div className="mb-3 flex items-center justify-between">
        <label htmlFor={`notes-${caseId}`} className="text-sm font-medium text-slate-700">
          Doctor notes
        </label>
        <SaveIndicator state={saveState} onRetry={retryNow} />
      </div>
      <textarea
        id={`notes-${caseId}`}
        value={value}
        onChange={handleChange}
        rows={10}
        placeholder="Record observations, follow-up plan, or context for this case..."
        className="w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
      />
    </Card>
  );
}

function SaveIndicator({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state === 'saving') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
        <Spinner size="sm" aria-label="Saving" /> Saving...
      </span>
    );
  }
  if (state === 'saved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-status-success-text">
        <CheckCircleIcon className="h-3.5 w-3.5" aria-hidden="true" /> Saved
      </span>
    );
  }
  if (state === 'error') {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 text-xs text-status-danger-text hover:underline"
      >
        <ExclamationCircleIcon className="h-3.5 w-3.5" aria-hidden="true" />
        Failed — try again
      </button>
    );
  }
  return <span className="text-xs text-slate-400">Auto-saves after 2s of inactivity</span>;
}
