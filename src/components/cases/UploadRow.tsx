'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowPathIcon, EyeIcon, PhotoIcon } from '@heroicons/react/20/solid';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { uploadsApi } from '@/lib/api/index';
import type { InferenceRunSummary, UploadOut } from '@/types/api';

function StatusBadge({ run }: { run: InferenceRunSummary | null }) {
  if (!run) return <Badge variant="neutral">Not analyzed</Badge>;

  switch (run.status) {
    case 'pending':
    case 'running':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-status-info-light px-2.5 py-0.5 text-xs font-medium text-status-info-text">
          <Spinner size="sm" aria-label="Analyzing" />
          Analyzing...
        </span>
      );
    case 'completed':
      return <Badge variant="warning">Ready to review</Badge>;
    case 'accepted':
      return <Badge variant="success">Accepted</Badge>;
    case 'rejected':
      return <Badge variant="danger">Rejected</Badge>;
    case 'failed':
      return (
        <Badge variant="danger" className="max-w-xs truncate">
          Failed: {run.error_message ?? 'Unknown error'}
        </Badge>
      );
    default:
      return <Badge variant="neutral">{run.status}</Badge>;
  }
}

interface UploadRowProps {
  upload: UploadOut;
  caseId: string;
  retrying: boolean;
  onRetry: (run: InferenceRunSummary) => void;
}

export function UploadRow({ upload, caseId, retrying, onRetry }: UploadRowProps) {
  const run = upload.latest_run;
  const canRetry = run?.status === 'failed' || run?.status === 'rejected';
  const canView = run !== null;

  // Local previewUrl state so we can swap in a freshly-signed URL when the
  // current one expires (BE-08 TTL = 15 min). Layer 2 of the 3-layer plan.
  const [previewUrl, setPreviewUrl] = useState<string | null>(upload.preview_url);
  const [previewBroken, setPreviewBroken] = useState(false);
  const [refreshingPreview, setRefreshingPreview] = useState(false);

  // When the parent fetches new data, prefer the fresh URL it carries.
  useEffect(() => {
    setPreviewUrl(upload.preview_url);
    setPreviewBroken(false);
  }, [upload.preview_url]);

  async function handleImageError() {
    if (refreshingPreview) return;
    setRefreshingPreview(true);
    try {
      const fresh = await uploadsApi.refreshPreviewUrl(upload.id);
      setPreviewUrl(fresh.preview_url);
      setPreviewBroken(false);
    } catch {
      setPreviewBroken(true);
    } finally {
      setRefreshingPreview(false);
    }
  }

  return (
    <li
      id={`upload-${upload.id}`}
      className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-4 py-3 last:border-b-0 sm:px-6"
    >
      <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50">
        {previewUrl && !previewBroken ? (
          <Image
            key={previewUrl}
            src={previewUrl}
            alt={upload.filename}
            width={64}
            height={64}
            className="h-full w-full object-cover"
            unoptimized
            onError={() => void handleImageError()}
          />
        ) : (
          <PhotoIcon className="h-8 w-8 text-slate-300" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">{upload.filename}</p>
        <p className="text-xs uppercase tracking-wide text-slate-400">{upload.file_type}</p>
      </div>

      <StatusBadge run={run} />

      <div className="flex items-center gap-2">
        {canView && (
          <Link href={`/cases/${caseId}/results?upload=${upload.id}`}>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<EyeIcon className="h-3.5 w-3.5" />}
            >
              View results
            </Button>
          </Link>
        )}
        {canRetry && run && (
          <Button
            variant="ghost"
            size="sm"
            loading={retrying}
            onClick={() => onRetry(run)}
            leftIcon={<ArrowPathIcon className="h-3.5 w-3.5" />}
          >
            Retry
          </Button>
        )}
      </div>
    </li>
  );
}
