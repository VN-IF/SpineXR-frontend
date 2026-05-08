'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { ArrowLeftIcon, ArrowUpTrayIcon } from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { uploadsApi } from '@/lib/api/index';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import type { UploadErrorCode } from '@/types/api';
import { type UploadItem, UploadFileItem } from './UploadFileItem';

const MAX_FILES = 5;
const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024;
const ACCEPT_EXT = ['.dcm', '.jpg', '.jpeg', '.png'] as const;
const ACCEPT_REGEX = /\.(dcm|jpe?g|png)$/i;

interface Step2Props {
  /** Returns the case id, creating the case lazily on the first call. */
  ensureCaseId: () => Promise<string>;
  /** If provided, renders a Back button until the case has been created. */
  onBack?: () => void;
  onAllUploaded: (caseId: string) => void;
}

export function Step2Upload({ ensureCaseId, onBack, onAllUploaded }: Step2Props) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [running, setRunning] = useState(false);
  // Set the moment the case is committed to the DB. After that, going Back
  // would orphan the case, so the Back button is hidden.
  const [resolvedCaseId, setResolvedCaseId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const itemsRef = useRef(items);
  useEffect(() => { itemsRef.current = items; }, [items]);

  // Revoke object URLs on unmount to avoid leaks.
  useEffect(() => {
    return () => {
      for (const it of itemsRef.current) {
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      }
      abortRef.current?.abort();
    };
  }, []);

  // Browser-level navigation guard while upload is in flight.
  useEffect(() => {
    if (!running) return;
    function beforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = '';
    }
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [running]);

  // ── File intake ────────────────────────────────────────────────────────

  const addFiles = useCallback(
    (incoming: FileList | File[]) => {
      const accepted: UploadItem[] = [];
      const rejected: string[] = [];
      const remainingSlots = MAX_FILES - items.length;

      for (const file of Array.from(incoming)) {
        if (accepted.length >= remainingSlots) {
          rejected.push(`${file.name}: limit of ${MAX_FILES} files reached`);
          continue;
        }
        if (!ACCEPT_REGEX.test(file.name)) {
          rejected.push(`${file.name}: unsupported file type`);
          continue;
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
          rejected.push(`${file.name}: exceeds 50 MB`);
          continue;
        }
        const isImage = file.type === 'image/jpeg' || file.type === 'image/png';
        accepted.push({
          id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          previewUrl: isImage ? URL.createObjectURL(file) : null,
          status: 'queued',
          progress: 0,
          error: null,
        });
      }

      if (accepted.length > 0) setItems((prev) => [...prev, ...accepted]);
      if (rejected.length > 0) toast.error(rejected.join('\n'));
    },
    [items.length],
  );

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.target.files) return;
    addFiles(e.target.files);
    e.target.value = '';
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
  }

  function removeItem(id: string) {
    setItems((prev) => {
      const target = prev.find((x) => x.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((x) => x.id !== id);
    });
  }

  // ── Upload pipeline ────────────────────────────────────────────────────

  function patch(id: string, change: Partial<UploadItem>) {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, ...change } : x)));
  }

  async function uploadOne(caseId: string, item: UploadItem, signal: AbortSignal): Promise<void> {
    patch(item.id, { status: 'presigning', progress: 0, error: null });
    const presign = await uploadsApi.requestPresign(caseId, {
      filename: item.file.name,
      file_type: item.file.type || 'application/octet-stream',
    });

    const form = new FormData();
    for (const [k, v] of Object.entries(presign.fields)) form.append(k, v);
    form.append('file', item.file);

    patch(item.id, { status: 'uploading', progress: 0 });
    await axios.post(presign.presigned_url, form, {
      signal,
      onUploadProgress: (e) => {
        const ratio = e.total ? e.loaded / e.total : e.loaded / item.file.size;
        patch(item.id, { progress: Math.min(1, ratio) });
      },
    });

    patch(item.id, { status: 'confirming', progress: 1 });
    try {
      await uploadsApi.confirmUpload(caseId, { upload_id: presign.upload_id });
    } catch (err) {
      // RUN_ALREADY_ACTIVE means the run is already running — that's fine,
      // FE-09 will show it. Treat as success.
      const code = axios.isAxiosError(err)
        ? (err.response?.data?.error_code as UploadErrorCode | undefined)
        : undefined;
      if (code !== 'RUN_ALREADY_ACTIVE') throw err;
    }
    patch(item.id, { status: 'done', progress: 1 });
  }

  function describeUploadError(err: unknown): string {
    if (axios.isCancel(err)) return 'Cancelled';
    if (!axios.isAxiosError(err)) return 'Upload failed';
    if (err.response?.status === 429) {
      return 'Upload limit reached (10/hour). Please try again later.';
    }
    const code = err.response?.data?.error_code as UploadErrorCode | undefined;
    switch (code) {
      case 'INVALID_FILE_TYPE':
        return 'File type rejected by server.';
      case 'S3_OBJECT_MISSING':
        return 'Upload to storage was incomplete. Please retry.';
      case 'UPLOAD_LIMIT_REACHED':
        return 'Case has reached the 5-image limit.';
    }
    if (err.response?.status === 403) return 'Storage rejected the upload.';
    return 'Upload failed';
  }

  async function handleStart() {
    if (running) return;
    if (items.length === 0) return;

    const uploadable = items.filter((x) => x.status !== 'done');
    if (uploadable.length === 0 && resolvedCaseId) {
      onAllUploaded(resolvedCaseId);
      return;
    }

    setRunning(true);

    // Lazily create the case. After this point, going back would orphan it.
    let caseId: string;
    try {
      caseId = await ensureCaseId();
      setResolvedCaseId(caseId);
    } catch {
      setRunning(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    let allOk = true;

    for (const item of uploadable) {
      try {
        await uploadOne(caseId, item, controller.signal);
      } catch (err) {
        allOk = false;
        const message = describeUploadError(err);
        patch(item.id, { status: 'error', error: message });
        if (axios.isAxiosError(err) && err.response?.status === 429) {
          break;
        }
      }
    }

    setRunning(false);
    abortRef.current = null;
    if (allOk) onAllUploaded(caseId);
  }

  // ── Render ─────────────────────────────────────────────────────────────

  const canStart = items.length > 0 && items.some((x) => x.status !== 'done') && !running;
  const allDone = items.length > 0 && items.every((x) => x.status === 'done');
  // Back is always available except while an upload is actively in flight, so
  // the user can abandon the wizard at any time — including after a failed
  // upload. Going back after the case row is created leaves an empty case in
  // the DB; that is acceptable (and recoverable from the dashboard).
  const showBack = !!onBack && !running;

  return (
    <div className="flex flex-col gap-4">
      <Card className="p-4 sm:p-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={cn(
            'flex flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed px-6 py-10 text-center transition-colors',
            dragOver
              ? 'border-primary-500 bg-primary-50'
              : 'border-slate-300 hover:border-slate-400',
          )}
        >
          <ArrowUpTrayIcon className="h-8 w-8 text-slate-400" aria-hidden="true" />
          <div>
            <p className="text-sm font-medium text-slate-700">
              Drag and drop X-ray files here
            </p>
            <p className="text-xs text-slate-500">
              {ACCEPT_EXT.join(', ')} · up to {MAX_FILES} files · max 50 MB each
            </p>
          </div>
          <input
            ref={fileInputRef}
            id="file-input"
            type="file"
            multiple
            accept={ACCEPT_EXT.join(',')}
            onChange={handleFileInput}
            className="hidden"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={items.length >= MAX_FILES || running}
          >
            Choose files
          </Button>
        </div>
      </Card>

      {items.length > 0 && (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-slate-100">
            {items.map((it) => (
              <UploadFileItem
                key={it.id}
                item={it}
                removable={!running && it.status !== 'done'}
                onRemove={() => removeItem(it.id)}
              />
            ))}
          </ul>
        </Card>
      )}

      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500">
          {items.length} / {MAX_FILES} files selected
        </p>
        <div className="flex items-center gap-2">
          {showBack && (
            <Button
              type="button"
              variant="ghost"
              onClick={onBack}
              leftIcon={<ArrowLeftIcon className="h-4 w-4" />}
            >
              Back
            </Button>
          )}
          <Button
            id="start-analysis-btn"
            type="button"
            variant="primary"
            loading={running}
            disabled={!canStart && !allDone}
            onClick={() => void handleStart()}
          >
            {allDone ? 'Continue' : 'Start analysis'}
          </Button>
        </div>
      </div>
    </div>
  );
}
