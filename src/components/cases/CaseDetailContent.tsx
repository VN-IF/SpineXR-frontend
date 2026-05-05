'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { ArrowPathIcon } from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Tabs } from '@/components/ui/tabs';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { useAuth } from '@/hooks/useAuth';
import { casesApi, inferenceApi, uploadsApi } from '@/lib/api/index';
import { toast } from '@/lib/toast';
import type { CaseOut, InferenceErrorCode, InferenceRunSummary, UploadOut } from '@/types/api';
import { CaseHeader } from './CaseHeader';
import { CaseNotesEditor } from './CaseNotesEditor';
import { UploadsList } from './UploadsList';

const POLL_INTERVAL_MS = 3000;

type TabKey = 'images' | 'notes';

function readTab(sp: URLSearchParams): TabKey {
  return sp.get('tab') === 'notes' ? 'notes' : 'images';
}

export function CaseDetailContent({ caseId }: { caseId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const tab = readTab(searchParams);
  const cameFromUpload = searchParams.get('from') === 'upload';

  const [caseRow, setCaseRow] = useState<CaseOut | null>(null);
  const [uploads, setUploads] = useState<UploadOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryingRunId, setRetryingRunId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const aliveRef = useRef(true);
  // Hint for one-shot scroll into the first upload after FE-05 redirect.
  const scrollOnceRef = useRef(cameFromUpload);
  // Throttle focus-triggered refetches to at most once per 30 s (BE-08 TTL is 15 min).
  const lastFocusRefetchRef = useRef(0);
  const FOCUS_REFETCH_THROTTLE_MS = 30_000;

  // ── Fetchers ──────────────────────────────────────────────────────────────

  const fetchAll = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const [c, us] = await Promise.all([
          casesApi.getCase(caseId),
          uploadsApi.listUploads(caseId),
        ]);
        if (!aliveRef.current) return;
        setCaseRow(c);
        setUploads(us);
      } catch (err) {
        if (!aliveRef.current) return;
        if (axios.isAxiosError(err) && (err.response?.status === 404 || err.response?.status === 403)) {
          setNotFound(true);
        } else if (silent) {
          toast.error('Failed to refresh case. Will retry.');
        } else {
          setError('Failed to load case.');
        }
      } finally {
        if (aliveRef.current && !silent) setLoading(false);
      }
    },
    [caseId],
  );

  const refetchUploads = useCallback(async () => {
    try {
      const us = await uploadsApi.listUploads(caseId);
      if (!aliveRef.current) return;
      setUploads(us);
    } catch {
      // Silent: polling will retry on the next tick.
    }
  }, [caseId]);

  useEffect(() => {
    aliveRef.current = true;
    void fetchAll();
    return () => {
      aliveRef.current = false;
    };
  }, [fetchAll]);

  // ── Polling while inference is running ────────────────────────────────────

  const hasRunning = uploads.some(
    (u) => u.latest_run?.status === 'running' || u.latest_run?.status === 'pending',
  );

  useEffect(() => {
    if (!hasRunning) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void refetchUploads();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [hasRunning, refetchUploads]);

  // ── Refetch on tab focus (preview-URL freshness layer 1) ──────────────────
  // Idle tabs may have stale presigned URLs (BE-08 expires them at 15 min).
  // When the user comes back, refetch so <img> tags get freshly-signed URLs.

  useEffect(() => {
    function onVisible() {
      if (document.visibilityState !== 'visible' || !aliveRef.current) return;
      const now = Date.now();
      if (now - lastFocusRefetchRef.current < FOCUS_REFETCH_THROTTLE_MS) return;
      lastFocusRefetchRef.current = now;
      void refetchUploads();
    }
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [refetchUploads]);

  // ── Scroll-into-view after upload redirect ────────────────────────────────

  useEffect(() => {
    if (!scrollOnceRef.current || uploads.length === 0) return;
    scrollOnceRef.current = false;
    const el = document.getElementById(`upload-${uploads[0].id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [uploads]);

  // ── URL helpers ───────────────────────────────────────────────────────────

  const setTab = useCallback(
    (next: TabKey) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next === 'images') params.delete('tab');
      else params.set('tab', next);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  // ── Retry ────────────────────────────────────────────────────────────────

  async function handleRetry(run: InferenceRunSummary) {
    setRetryingRunId(run.id);
    try {
      await inferenceApi.retryRun(run.id);
      await refetchUploads();
    } catch (err) {
      const code = axios.isAxiosError(err)
        ? (err.response?.data?.error_code as InferenceErrorCode | undefined)
        : undefined;
      if (code === 'RUN_NOT_RETRYABLE') {
        toast.error('This run cannot be retried in its current state.');
      } else {
        toast.error('Failed to retry. Please try again.');
      }
    } finally {
      if (aliveRef.current) setRetryingRunId(null);
    }
  }

  // ── Delete ───────────────────────────────────────────────────────────────

  async function handleDelete() {
    setDeleting(true);
    try {
      await casesApi.deleteCase(caseId);
      toast.success('Case deleted');
      router.replace('/dashboard');
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        toast.error('Case no longer exists.');
        router.replace('/dashboard');
      } else {
        toast.error('Failed to delete case. Please try again.');
        setDeleting(false);
        setConfirmDelete(false);
      }
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  if (notFound) {
    return (
      <Card className="flex flex-col items-center gap-4 py-16 text-center">
        <h2 className="text-lg font-semibold text-slate-900">Case not found</h2>
        <p className="max-w-md text-sm text-slate-500">
          The case does not exist or you do not have permission to view it.
        </p>
        <Link href="/dashboard">
          <Button variant="primary" size="sm">
            Back to dashboard
          </Button>
        </Link>
      </Card>
    );
  }

  if (loading || !caseRow) {
    return (
      <Card className="flex items-center justify-center py-16">
        <Spinner size="lg" />
      </Card>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col gap-3">
        <div className="rounded-lg border border-status-danger-light bg-status-danger-light px-4 py-3 text-sm text-status-danger-text">
          {error}
        </div>
        <Button variant="secondary" size="sm" onClick={() => void fetchAll()}>
          Retry
        </Button>
      </div>
    );
  }

  // Owner-or-admin write rule (matches BE-06 authorization model).
  const canEdit = !!user && (caseRow.created_by === user.id || user.role === 'admin');
  const canDelete = canEdit;

  return (
    <div className="flex flex-col gap-6">
      <CaseHeader
        caseRow={caseRow}
        uploads={uploads}
        canEdit={canEdit}
        canDelete={canDelete}
        onDelete={() => setConfirmDelete(true)}
        deleting={deleting}
      />

      {hasRunning && (
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <ArrowPathIcon className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Polling for inference results every 3 seconds
        </div>
      )}

      <Tabs
        selectedIndex={tab === 'notes' ? 1 : 0}
        onChange={(i) => setTab(i === 1 ? 'notes' : 'images')}
        items={[
          {
            label: 'Images & Results',
            content: (
              <UploadsList
                uploads={uploads}
                caseId={caseId}
                retryingRunId={retryingRunId}
                onRetry={(r) => void handleRetry(r)}
              />
            ),
          },
          {
            label: 'Doctor notes',
            content: (
              <CaseNotesEditor
                caseId={caseId}
                initialNotes={caseRow.notes}
                onSaved={(notes) =>
                  setCaseRow((prev) => (prev ? { ...prev, notes } : prev))
                }
              />
            ),
          },
        ]}
      />

      <ConfirmDialog
        open={confirmDelete}
        title="Delete case?"
        description="This action cannot be undone. All images and results will be deleted."
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
