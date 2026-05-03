'use client';

import Image from 'next/image';
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  PhotoIcon,
  TrashIcon,
} from '@heroicons/react/20/solid';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export type FileItemStatus =
  | 'queued'
  | 'presigning'
  | 'uploading'
  | 'confirming'
  | 'done'
  | 'error';

export interface UploadItem {
  id: string;
  file: File;
  previewUrl: string | null;
  status: FileItemStatus;
  progress: number;
  error: string | null;
}

const STATUS_LABEL: Record<FileItemStatus, string> = {
  queued: 'Ready',
  presigning: 'Preparing...',
  uploading: 'Uploading',
  confirming: 'Finalizing...',
  done: 'Done',
  error: 'Error',
};

interface Props {
  item: UploadItem;
  removable: boolean;
  onRemove: () => void;
}

export function UploadFileItem({ item, removable, onRemove }: Props) {
  const isImage = item.file.type === 'image/jpeg' || item.file.type === 'image/png';
  const sizeMb = (item.file.size / 1024 / 1024).toFixed(1);

  return (
    <li className="flex items-center gap-4 border-b border-slate-100 px-4 py-3 last:border-b-0 sm:px-6">
      <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50">
        {isImage && item.previewUrl ? (
          <Image
            src={item.previewUrl}
            alt={item.file.name}
            width={56}
            height={56}
            className="h-full w-full object-cover"
            unoptimized
          />
        ) : (
          <PhotoIcon className="h-7 w-7 text-slate-300" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">{item.file.name}</p>
        <p className="text-xs text-slate-500">{sizeMb} MB</p>
        {(item.status === 'uploading' || item.status === 'presigning' || item.status === 'confirming') && (
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn('h-full bg-primary-600 transition-[width] duration-150')}
              style={{ width: `${Math.round(item.progress * 100)}%` }}
            />
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <StatusBadge item={item} />
        {removable && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${item.file.name}`}
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-status-danger"
          >
            <TrashIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </li>
  );
}

function StatusBadge({ item }: { item: UploadItem }) {
  if (item.status === 'done') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-status-success-text">
        <CheckCircleIcon className="h-4 w-4" aria-hidden="true" /> Done
      </span>
    );
  }
  if (item.status === 'error') {
    return (
      <span className="inline-flex max-w-[14rem] items-center gap-1 truncate text-xs font-medium text-status-danger-text">
        <ExclamationCircleIcon className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
        {item.error ?? 'Error'}
      </span>
    );
  }
  if (item.status === 'queued') {
    return <span className="text-xs text-slate-500">Ready</span>;
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
      <Spinner size="sm" aria-label={STATUS_LABEL[item.status]} />
      {STATUS_LABEL[item.status]}
    </span>
  );
}
