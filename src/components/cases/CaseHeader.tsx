'use client';

import Link from 'next/link';
import { ArrowLeftIcon, TrashIcon } from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/button';
import { FormattedDateTime } from '@/components/ui/formatted-date';
import type { CaseOut, UploadOut } from '@/types/api';
import { CaseStatusBadge, deriveCaseStatus } from './CaseStatusBadge';

interface CaseHeaderProps {
  caseRow: CaseOut;
  uploads: UploadOut[];
  canDelete: boolean;
  onDelete: () => void;
  deleting?: boolean;
}

export function CaseHeader({ caseRow, uploads, canDelete, onDelete, deleting }: CaseHeaderProps) {
  const status = deriveCaseStatus(caseRow, uploads);

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
        Back to dashboard
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-slate-900">
              {caseRow.patient_code ?? <span className="italic text-slate-400">No case</span>}
            </h1>
            <CaseStatusBadge status={status} />
          </div>
          <p className="text-sm text-slate-500">
            Created <FormattedDateTime iso={caseRow.created_at} />
          </p>
        </div>

        {canDelete && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onDelete}
            loading={deleting}
            leftIcon={<TrashIcon className="h-4 w-4 text-status-danger" />}
            className="text-status-danger hover:bg-status-danger-light"
          >
            Delete case
          </Button>
        )}
      </div>
    </div>
  );
}
