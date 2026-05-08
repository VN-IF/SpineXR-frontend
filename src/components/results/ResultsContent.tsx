'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { ArrowLeftIcon, BellAlertIcon } from '@heroicons/react/20/solid';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { casesApi, inferenceApi, uploadsApi } from '@/lib/api/index';
import { toast } from '@/lib/toast';
import type {
  CaseOut,
  InferenceErrorCode,
  InferenceRunOut,
  InferenceStatus,
  UploadOut,
} from '@/types/api';
import { ImageViewer } from './ImageViewer';
import { ResultPanel } from './ResultPanel';
import { RunHistoryFooter } from './RunHistoryFooter';

const POLL_INTERVAL_MS = 3000;

interface ResultsContentProps {
  caseId: string;
  uploadId: string;
}

const STATUS_BADGE: Record<
  InferenceStatus,
  { variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral'; label: string }
> = {
  pending: { variant: 'info', label: 'Analysing' },
  running: { variant: 'info', label: 'Analysing' },
  completed: { variant: 'warning', label: 'Awaiting review' },
  accepted: { variant: 'success', label: 'Accepted' },
  rejected: { variant: 'danger', label: 'Rejected' },
  failed: { variant: 'danger', label: 'Failed' },
};

export function ResultsContent({ caseId, uploadId }: ResultsContentProps) {
  const router = useRouter();
  const aliveRef = useRef(true);

  const [caseRow, setCaseRow] = useState<CaseOut | null>(null);
  const [upload, setUpload] = useState<UploadOut | null>(null);
  const [runs, setRuns] = useState<InferenceRunOut[]>([]); // newest-first
  const [selectedRun, setSelectedRun] = useState<InferenceRunOut | null>(null);
  const [selectedDetectionIndex, setSelectedDetectionIndex] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Toast-like banner shown when latest run completes while user is viewing an older run.
  const [newRunReady, setNewRunReady] = useState<string | null>(null);

  const [acceptLoading, setAcceptLoading] = useState(false);
  const [rejectLoading, setRejectLoading] = useState(false);
  const [retryLoading, setRetryLoading] = useState(false);

  const latest: InferenceRunOut | null = runs[0] ?? null;
  const isViewingLatest = !!latest && selectedRun?.id === latest.id;

  // ── Initial load ────────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, u, r] = await Promise.all([
        casesApi.getCase(caseId),
        uploadsApi.getUpload(uploadId),
        inferenceApi.listRuns(uploadId),
      ]);
      if (!aliveRef.current) return;

      // Defense: ensure the upload truly belongs to this case.
      if (u.case_id !== caseId) {
        setNotFound(true);
        return;
      }

      setCaseRow(c);
      setUpload(u);
      setRuns(r);

      // Default selected run = newest (first item, since BE returns desc).
      const newest = r[0] ?? null;
      if (newest) {
        // Fetch full detail for newest so result_json is loaded.
        const detail = await inferenceApi.getRun(newest.id);
        if (!aliveRef.current) return;
        setSelectedRun(detail);
        // Replace newest in runs with the fresh detail (BE list may omit result_json).
        setRuns((prev) => prev.map((x) => (x.id === detail.id ? detail : x)));
      }
    } catch (err) {
      if (!aliveRef.current) return;
      const status = axios.isAxiosError(err) ? err.response?.status : undefined;
      if (status === 404 || status === 403) {
        setNotFound(true);
      } else {
        setError('Unable to load analysis results.');
      }
    } finally {
      if (aliveRef.current) setLoading(false);
    }
  }, [caseId, uploadId]);

  useEffect(() => {
    aliveRef.current = true;
    void fetchAll();
    return () => {
      aliveRef.current = false;
    };
  }, [fetchAll]);

  // ── Selecting a run from the footer ─────────────────────────────────────────
  const selectRun = useCallback(
    async (runId: string) => {
      if (selectedRun?.id === runId) return;
      // Optimistic: drop result_json until the fresh fetch arrives so the
      // viewer doesn't show stale boxes for the previous run.
      setSelectedDetectionIndex(null);
      const summary = runs.find((r) => r.id === runId);
      if (summary) setSelectedRun(summary);
      try {
        const detail = await inferenceApi.getRun(runId);
        if (!aliveRef.current) return;
        setSelectedRun(detail);
        setRuns((prev) => prev.map((x) => (x.id === detail.id ? detail : x)));
      } catch {
        if (!aliveRef.current) return;
        toast.error('Unable to load this run. Please try again.');
      }
    },
    [runs, selectedRun?.id],
  );

  // ── Polling latest while it's pending/running ───────────────────────────────
  useEffect(() => {
    if (!latest) return;
    if (latest.status !== 'pending' && latest.status !== 'running') return;

    const id = setInterval(async () => {
      try {
        const fresh = await inferenceApi.getRun(latest.id);
        if (!aliveRef.current) return;
        setRuns((prev) => prev.map((x) => (x.id === fresh.id ? fresh : x)));

        // If user is viewing latest, mirror the fresh state into selectedRun.
        // Otherwise, when latest hits a terminal state, surface a banner.
        if (selectedRun?.id === fresh.id) {
          setSelectedRun(fresh);
        } else if (
          fresh.status !== 'pending' &&
          fresh.status !== 'running'
        ) {
          setNewRunReady(fresh.id);
        }
      } catch {
        // Network blip — next tick will retry.
      }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(id);
  }, [latest, selectedRun?.id]);

  // Dismiss the "new run ready" banner once the user actually views latest.
  useEffect(() => {
    if (newRunReady && selectedRun?.id === newRunReady) setNewRunReady(null);
  }, [newRunReady, selectedRun?.id]);

  // ── Doctor actions (always against `latest`) ────────────────────────────────
  async function refreshAfterAction() {
    try {
      const fresh = await inferenceApi.listRuns(uploadId);
      if (!aliveRef.current) return;
      setRuns(fresh);
      // If the run currently shown is still in the list, refresh its detail.
      const currentId = selectedRun?.id;
      if (currentId) {
        const stillThere = fresh.find((r) => r.id === currentId);
        if (stillThere) {
          const detail = await inferenceApi.getRun(currentId);
          if (!aliveRef.current) return;
          setSelectedRun(detail);
          setRuns((prev) => prev.map((x) => (x.id === detail.id ? detail : x)));
        }
      }
    } catch {
      // Best-effort.
    }
  }

  function actionErrorCode(err: unknown): InferenceErrorCode | undefined {
    return axios.isAxiosError(err)
      ? (err.response?.data?.error_code as InferenceErrorCode | undefined)
      : undefined;
  }

  async function handleAccept() {
    if (!latest || latest.status !== 'completed') return;
    setAcceptLoading(true);
    try {
      const updated = await inferenceApi.acceptRun(latest.id);
      if (!aliveRef.current) return;
      setRuns((prev) => prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
      if (selectedRun?.id === updated.id) setSelectedRun({ ...selectedRun, ...updated });
      toast.success('Result accepted.');
    } catch (err) {
      if (actionErrorCode(err) === 'RUN_NOT_ACCEPTABLE') {
        toast.error('Cannot accept this run in its current state.');
      } else {
        toast.error('Accept failed. Please try again.');
      }
      await refreshAfterAction();
    } finally {
      if (aliveRef.current) setAcceptLoading(false);
    }
  }

  async function handleReject() {
    if (!latest || latest.status !== 'completed') return;
    setRejectLoading(true);
    try {
      const updated = await inferenceApi.rejectRun(latest.id);
      if (!aliveRef.current) return;
      setRuns((prev) => prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
      if (selectedRun?.id === updated.id) setSelectedRun({ ...selectedRun, ...updated });
      toast.success('Result rejected.');
    } catch (err) {
      if (actionErrorCode(err) === 'RUN_NOT_REJECTABLE') {
        toast.error('Cannot reject this run in its current state.');
      } else {
        toast.error('Reject failed. Please try again.');
      }
      await refreshAfterAction();
    } finally {
      if (aliveRef.current) setRejectLoading(false);
    }
  }

  async function handleRetry() {
    if (!latest || (latest.status !== 'failed' && latest.status !== 'rejected')) return;
    setRetryLoading(true);
    try {
      const newRun = await inferenceApi.retryRun(latest.id);
      if (!aliveRef.current) return;
      setRuns((prev) => [newRun, ...prev]);
      setSelectedRun(newRun);
      toast.success('Re-analysis started.');
    } catch (err) {
      const code = actionErrorCode(err);
      if (code === 'RUN_NOT_RETRYABLE') {
        toast.error('Cannot retry this run.');
      } else if (code === 'RUN_ALREADY_ACTIVE') {
        toast.error('A run is already in progress.');
      } else {
        toast.error('Retry failed. Please try again.');
      }
      await refreshAfterAction();
    } finally {
      if (aliveRef.current) setRetryLoading(false);
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  if (notFound) {
    return (
      <Card className="flex flex-col items-center gap-4 py-16 text-center">
        <h2 className="text-lg font-semibold text-slate-900">
          Not found or you do not have access
        </h2>
        <p className="max-w-md text-sm text-slate-500">
          This results page cannot be displayed.
        </p>
        <Button variant="primary" size="sm" onClick={() => router.replace('/dashboard')}>
          Back to dashboard
        </Button>
      </Card>
    );
  }

  if (loading || !caseRow || !upload) {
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

  const showAnalyzingOverlay =
    selectedRun && (selectedRun.status === 'pending' || selectedRun.status === 'running');

  return (
    <div className="flex flex-col gap-4">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-slate-500" aria-label="Breadcrumb">
        <Link href="/dashboard" className="hover:text-slate-700">
          Dashboard
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/cases/${caseId}`} className="hover:text-slate-700">
          Case {caseRow.patient_code ?? caseRow.id}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-slate-700">Results</span>
      </nav>

      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={`/cases/${caseId}`}
            className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Back to case
          </Link>
          <span className="text-sm text-slate-300" aria-hidden="true">
            |
          </span>
          <p className="truncate text-sm text-slate-700">
            <span className="font-medium">{upload.filename}</span>
          </p>
        </div>
        {selectedRun && (
          <Badge variant={STATUS_BADGE[selectedRun.status].variant}>
            {STATUS_BADGE[selectedRun.status].label}
            {!isViewingLatest && ' · old run'}
          </Badge>
        )}
      </header>

      {/* New-run banner */}
      {newRunReady && latest && newRunReady === latest.id && (
        <button
          type="button"
          onClick={() => void selectRun(latest.id)}
          className="flex items-center gap-2 rounded-md border border-status-info bg-status-info-light px-3 py-2 text-left text-sm text-status-info-text shadow-card hover:bg-sky-100"
        >
          <BellAlertIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
          A new run has completed — click to view.
        </button>
      )}

      {/* Main 2-col area */}
      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="min-w-0 flex-1">
          <ImageViewer
            uploadId={upload.id}
            initialPreviewUrl={upload.preview_url}
            resultJson={selectedRun?.result_json ?? null}
            selectedIndex={selectedDetectionIndex}
            onSelectDetection={setSelectedDetectionIndex}
            forceHideBoxes={!!showAnalyzingOverlay}
            overlay={
              showAnalyzingOverlay ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/70 text-white">
                  <Spinner size="lg" />
                  <p className="text-sm">Analysing image...</p>
                </div>
              ) : selectedRun?.status === 'failed' ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/80 text-center text-white">
                  <p className="text-sm font-semibold">Analysis failed</p>
                  <p className="max-w-md text-xs text-slate-200">
                    {selectedRun.error_message ?? 'Reason unknown.'}
                  </p>
                </div>
              ) : null
            }
          />
        </div>

        <ResultPanel
          run={selectedRun}
          isLatest={isViewingLatest}
          selectedIndex={selectedDetectionIndex}
          onSelectDetection={setSelectedDetectionIndex}
          onAccept={() => void handleAccept()}
          onReject={() => void handleReject()}
          onRetry={() => void handleRetry()}
          acceptLoading={acceptLoading}
          rejectLoading={rejectLoading}
          retryLoading={retryLoading}
        />
      </div>

      {/* Footer: run history */}
      <RunHistoryFooter
        runs={runs}
        selectedRunId={selectedRun?.id ?? null}
        onSelect={(id) => void selectRun(id)}
      />
    </div>
  );
}
