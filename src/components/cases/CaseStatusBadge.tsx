'use client';

import { Badge } from '@/components/ui/badge';
import type { CaseOut, UploadOut } from '@/types/api';

export type DerivedCaseStatus = 'empty' | 'analyzing' | 'ready' | 'completed';

export function deriveCaseStatus(caseRow: CaseOut, uploads: UploadOut[]): DerivedCaseStatus {
  if (uploads.length === 0) return 'empty';

  const hasRunning = uploads.some(
    (u) => u.latest_run?.status === 'running' || u.latest_run?.status === 'pending',
  );
  if (hasRunning) return 'analyzing';

  if (caseRow.status === 'completed') return 'completed';

  const hasReviewable = uploads.some((u) => u.latest_run?.status === 'completed');
  return hasReviewable ? 'ready' : 'analyzing';
}

export function CaseStatusBadge({ status }: { status: DerivedCaseStatus }) {
  if (status === 'empty') return <Badge variant="neutral">No uploads</Badge>;
  if (status === 'analyzing') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-status-info-light px-2.5 py-0.5 text-xs font-medium text-status-info-text">
        <span
          className="pulse-dot inline-block h-1.5 w-1.5 rounded-full bg-status-info"
          aria-hidden="true"
        />
        Analyzing
      </span>
    );
  }
  if (status === 'ready') return <Badge variant="warning">Ready to review</Badge>;
  return <Badge variant="success">Completed</Badge>;
}
