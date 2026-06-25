'use client';

import { useEffect, useRef } from 'react';
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
} from '@heroicons/react/20/solid';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { Detection, InferenceRunOut } from '@/types/api';
import { confidenceTone, labelColor, labelDisplay } from './labels';

interface ResultPanelProps {
  run: InferenceRunOut | null;
  /** True iff this run is the latest run for the upload (gates action buttons). */
  isLatest: boolean;
  selectedIndex: number | null;
  onSelectDetection: (index: number | null) => void;
  onAccept?: () => void;
  onReject?: () => void;
  onRetry?: () => void;
  acceptLoading?: boolean;
  rejectLoading?: boolean;
  retryLoading?: boolean;
}

export function ResultPanel({
  run,
  isLatest,
  selectedIndex,
  onSelectDetection,
  onAccept,
  onReject,
  onRetry,
  acceptLoading = false,
  rejectLoading = false,
  retryLoading = false,
}: ResultPanelProps) {
  if (!run) {
    return (
      <PanelShell>
        <div className="flex flex-1 items-center justify-center py-16">
          <Spinner size="lg" />
        </div>
      </PanelShell>
    );
  }

  if (run.status === 'pending' || run.status === 'running') {
    return (
      <PanelShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
          <Spinner size="lg" />
          <p className="text-sm text-slate-600">Analysing image...</p>
        </div>
        <Disclaimer />
      </PanelShell>
    );
  }

  if (run.status === 'failed') {
    return (
      <PanelShell>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-12 text-center">
          <ExclamationTriangleIcon className="h-10 w-10 text-status-danger" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-status-danger-text">
              Analysis failed
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {run.error_message ?? 'Reason unknown.'}
            </p>
          </div>
          {isLatest && onRetry && (
            <Button onClick={onRetry} loading={retryLoading} size="sm" variant="primary">
              Retry
            </Button>
          )}
        </div>
        <Disclaimer />
      </PanelShell>
    );
  }

  // completed / accepted / rejected — render detections
  const detections = run.result_json?.detections ?? [];
  const allLowConfidence =
    detections.length > 0 && detections.every((d) => d.confidence < 0.5);

  return (
    <PanelShell>
      {/* Status header */}
      <div className="border-b border-slate-100 px-4 py-3">
        {run.status === 'accepted' && (
          <Badge variant="success" className="gap-1.5">
            <CheckCircleIcon className="h-3.5 w-3.5" /> Accepted
          </Badge>
        )}
        {run.status === 'rejected' && (
          <Badge variant="danger" className="gap-1.5">
            <XCircleIcon className="h-3.5 w-3.5" /> Rejected
          </Badge>
        )}
        {run.status === 'completed' && (
          <Badge variant="warning">Awaiting review</Badge>
        )}
      </div>

      {/* Action buttons (latest only, completed only — not accepted/rejected which are terminal) */}
      {isLatest && run.status === 'completed' && (
        <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-3">
          <Button
            onClick={onAccept}
            loading={acceptLoading}
            disabled={rejectLoading}
            variant="primary"
            size="sm"
          >
            Accept result
          </Button>
          <Button
            onClick={onReject}
            loading={rejectLoading}
            disabled={acceptLoading}
            variant="danger"
            size="sm"
          >
            Reject
          </Button>
        </div>
      )}

      {/* Retry on rejected (latest only) */}
      {isLatest && run.status === 'rejected' && onRetry && (
        <div className="border-b border-slate-100 px-4 py-3">
          <Button onClick={onRetry} loading={retryLoading} variant="primary" size="sm">
            Retry analysis
          </Button>
        </div>
      )}

      {/* Low-confidence warning */}
      {allLowConfidence && (
        <div className="border-b border-status-warning bg-status-warning-light px-4 py-2 text-xs text-status-warning-text">
          ⚠ Low confidence — please review carefully.
        </div>
      )}

      {/* Detections list */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {detections.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No abnormalities detected.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {detections.map((d, i) => (
              <DetectionItem
                key={i}
                index={i}
                detection={d}
                selected={i === selectedIndex}
                onClick={() => onSelectDetection(i === selectedIndex ? null : i)}
              />
            ))}
          </ul>
        )}
      </div>

      <Disclaimer />
    </PanelShell>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function PanelShell({ children }: { children: React.ReactNode }) {
  return (
    <aside className="flex h-[600px] w-full flex-col rounded-lg border border-slate-200 bg-white shadow-card lg:h-[720px] lg:w-80">
      {children}
    </aside>
  );
}

function Disclaimer() {
  return (
    <p className="border-t border-slate-100 px-4 py-3 text-[11px] leading-snug text-slate-500">
      ⚠ Results are AI-generated and provided for reference only. A clinician
      must review and confirm them before using for diagnosis.
    </p>
  );
}

interface DetectionItemProps {
  index: number;
  detection: Detection;
  selected: boolean;
  onClick: () => void;
}

function DetectionItem({ detection, selected, onClick }: DetectionItemProps) {
  const ref = useRef<HTMLLIElement | null>(null);
  const color = labelColor(detection.label);
  const tone = confidenceTone(detection.confidence);
  const widthPct = Math.round(detection.confidence * 100);

  useEffect(() => {
    if (selected && ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selected]);

  const toneBar: Record<typeof tone, string> = {
    high: 'bg-status-success',
    mid: 'bg-status-warning',
    low: 'bg-status-danger',
  };

  return (
    <li
      ref={ref}
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className={`flex cursor-pointer flex-col gap-1 rounded-md border px-3 py-2 transition-colors ${
        selected
          ? 'border-primary-500 bg-primary-50'
          : 'border-slate-200 bg-white hover:bg-slate-50'
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
        <span className="flex-1 text-sm font-semibold text-slate-900">
          {labelDisplay(detection.label)}
        </span>
        {detection.vertebra && (
          <span className="rounded-sm bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-600">
            {detection.vertebra}
          </span>
        )}
        <span className="text-xs font-medium text-slate-700">{widthPct}%</span>
      </div>
      <p className="pl-4 text-xs text-slate-500">{detection.label}</p>
      <div className="ml-4 mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full ${toneBar[tone]} transition-all duration-500 ease-out`}
          style={{ width: `${widthPct}%` }}
        />
      </div>
    </li>
  );
}
