'use client';

import { Card } from '@/components/ui/card';
import type { InferenceRunSummary, UploadOut } from '@/types/api';
import { UploadRow } from './UploadRow';

interface UploadsListProps {
  uploads: UploadOut[];
  caseId: string;
  retryingRunId: string | null;
  onRetry: (run: InferenceRunSummary) => void;
}

export function UploadsList({ uploads, caseId, retryingRunId, onRetry }: UploadsListProps) {
  if (uploads.length === 0) {
    return (
      <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
        <p className="text-sm font-medium text-slate-700">No uploads yet</p>
        <p className="text-xs text-slate-500">
          Images for this case will appear here once uploaded.
        </p>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <ul className="divide-y divide-slate-100">
        {uploads.map((u) => (
          <UploadRow
            key={u.id}
            upload={u}
            caseId={caseId}
            retrying={retryingRunId === u.latest_run?.id}
            onRetry={onRetry}
          />
        ))}
      </ul>
    </Card>
  );
}
