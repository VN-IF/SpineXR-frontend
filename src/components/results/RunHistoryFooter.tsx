'use client';

import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { FormattedDateTime } from '@/components/ui/formatted-date';
import { Spinner } from '@/components/ui/spinner';
import type { InferenceRunOut, InferenceStatus } from '@/types/api';

interface RunHistoryFooterProps {
  /** Newest-first as returned by the BE — the component reverses internally. */
  runs: InferenceRunOut[];
  selectedRunId: string | null;
  onSelect: (runId: string) => void;
}

const STATUS_LABEL: Record<InferenceStatus, string> = {
  pending: 'Pending',
  running: 'Running',
  completed: 'Completed',
  accepted: 'Accepted',
  rejected: 'Rejected',
  failed: 'Failed',
};

function statusVariant(s: InferenceStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (s) {
    case 'accepted':
      return 'success';
    case 'completed':
      return 'warning';
    case 'rejected':
    case 'failed':
      return 'danger';
    case 'pending':
    case 'running':
      return 'info';
    default:
      return 'neutral';
  }
}

export function RunHistoryFooter({
  runs,
  selectedRunId,
  onSelect,
}: RunHistoryFooterProps) {
  // Spec: BE returns newest-first; FE reverses so #1 is the first attempt.
  const ordered = useMemo(() => [...runs].reverse(), [runs]);

  if (ordered.length === 0) {
    return null;
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white shadow-card">
      <header className="border-b border-slate-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-900">
          Run history
          <span className="ml-2 text-xs font-normal text-slate-500">
            ({ordered.length} {ordered.length === 1 ? 'run' : 'runs'})
          </span>
        </h2>
      </header>
      <ol className="flex flex-wrap gap-2 px-4 py-3">
        {ordered.map((run, i) => {
          const seq = i + 1;
          const isSelected = run.id === selectedRunId;
          const isFailed = run.status === 'failed';
          const isRunning = run.status === 'running' || run.status === 'pending';
          const timestamp = run.completed_at ?? run.started_at ?? run.created_at;

          return (
            <li key={run.id}>
              <button
                type="button"
                disabled={isFailed}
                onClick={() => onSelect(run.id)}
                className={`flex min-w-[180px] flex-col items-start gap-1.5 rounded-md border px-3 py-2 text-left transition-colors ${
                  isSelected
                    ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-200'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                } ${isFailed ? 'cursor-not-allowed opacity-50 hover:bg-white' : ''}`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">#{seq}</span>
                  {isRunning ? (
                    <span className="inline-flex items-center gap-1 text-xs text-status-info-text">
                      <Spinner size="sm" /> {STATUS_LABEL[run.status]}
                    </span>
                  ) : (
                    <Badge variant={statusVariant(run.status)}>
                      {STATUS_LABEL[run.status]}
                    </Badge>
                  )}
                </div>
                <span className="text-xs text-slate-500">
                  <FormattedDateTime iso={timestamp} />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
