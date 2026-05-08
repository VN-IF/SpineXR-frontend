import { http, HttpResponse } from 'msw';
import type { InferenceRunOut } from '@/types/api';
import { SPINE_PATHOLOGY_RESULTS } from '../fixtures/inference';
import { counters, runsStore } from '../state';
import { delay } from '../delay';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

const DEFAULT_MODEL = 'yolov8m-spinexr-v0.1';
const DEFAULT_IMAGE_W = 512;
const DEFAULT_IMAGE_H = 768;

// Tracks how many times the run-detail polling endpoint has been hit per run,
// so pending → running → completed advances without a real worker.
const pollCounts = new Map<string, number>();

function makeRun(uploadId: string): InferenceRunOut {
  const runId = `run-${counters.run++}`;
  const now = new Date().toISOString();
  const run: InferenceRunOut = {
    id: runId,
    upload_id: uploadId,
    status: 'pending',
    result_json: null,
    error_message: null,
    started_at: null,
    completed_at: null,
    created_at: now,
  };
  runsStore.push(run);
  pollCounts.set(runId, 0);
  return run;
}

export const inferenceHandlers = [
  // ── List runs for an upload (footer history) ──────────────────────────────
  // Spec: backend returns newest-first (`created_at desc`); FE reverses.
  http.get(`${BASE}/v1/uploads/:uploadId/runs`, async ({ params }) => {
    await delay(250);
    const runs = runsStore
      .filter((r) => r.upload_id === params.uploadId)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    return HttpResponse.json(runs);
  }),

  // ── Get single run (used for detail + polling) ────────────────────────────
  // Each call advances pending → running → completed for runs that started
  // life as pending (i.e. have an entry in pollCounts).
  http.get(`${BASE}/v1/runs/:runId`, async ({ params }) => {
    await delay(400);
    const runId = params.runId as string;
    const index = runsStore.findIndex((r) => r.id === runId);
    if (index === -1) return HttpResponse.json({ detail: 'Run not found' }, { status: 404 });

    const run = runsStore[index];

    // Terminal runs are immutable — return as-is.
    if (run.status !== 'pending' && run.status !== 'running') {
      return HttpResponse.json(run);
    }

    const callCount = (pollCounts.get(runId) ?? 0) + 1;
    pollCounts.set(runId, callCount);
    const now = new Date().toISOString();

    if (run.status === 'pending' && callCount === 1) {
      const updated: InferenceRunOut = { ...run, status: 'running', started_at: now };
      runsStore[index] = updated;
      return HttpResponse.json(updated);
    }

    const detectionSet = SPINE_PATHOLOGY_RESULTS[index % SPINE_PATHOLOGY_RESULTS.length];
    const completed: InferenceRunOut = {
      ...run,
      status: 'completed',
      started_at: run.started_at ?? now,
      completed_at: now,
      result_json: {
        model_version: DEFAULT_MODEL,
        inference_time_ms: 800 + (index % 5) * 60,
        image_width: DEFAULT_IMAGE_W,
        image_height: DEFAULT_IMAGE_H,
        detections: detectionSet,
      },
    };
    runsStore[index] = completed;
    return HttpResponse.json(completed);
  }),

  // ── Accept (only allowed for `completed` runs) ────────────────────────────
  http.post(`${BASE}/v1/runs/:runId/accept`, async ({ params }) => {
    await delay(300);
    const runId = params.runId as string;
    const idx = runsStore.findIndex((r) => r.id === runId);
    if (idx === -1) return HttpResponse.json({ detail: 'Run not found' }, { status: 404 });
    if (runsStore[idx].status !== 'completed') {
      return HttpResponse.json(
        { error_code: 'RUN_NOT_ACCEPTABLE', message: 'Only completed runs can be accepted.' },
        { status: 400 },
      );
    }
    runsStore[idx] = { ...runsStore[idx], status: 'accepted' };
    return HttpResponse.json(runsStore[idx]);
  }),

  // ── Reject (only allowed for `completed` runs) ────────────────────────────
  http.post(`${BASE}/v1/runs/:runId/reject`, async ({ params }) => {
    await delay(300);
    const runId = params.runId as string;
    const idx = runsStore.findIndex((r) => r.id === runId);
    if (idx === -1) return HttpResponse.json({ detail: 'Run not found' }, { status: 404 });
    if (runsStore[idx].status !== 'completed') {
      return HttpResponse.json(
        { error_code: 'RUN_NOT_REJECTABLE', message: 'Only completed runs can be rejected.' },
        { status: 400 },
      );
    }
    runsStore[idx] = { ...runsStore[idx], status: 'rejected' };
    return HttpResponse.json(runsStore[idx]);
  }),

  // ── Retry (failed/rejected → new running run on same upload) ──────────────
  http.post(`${BASE}/v1/runs/:runId/retry`, async ({ params }) => {
    await delay(400);
    const runId = params.runId as string;
    const original = runsStore.find((r) => r.id === runId);
    if (!original) return HttpResponse.json({ detail: 'Run not found' }, { status: 404 });

    if (original.status !== 'failed' && original.status !== 'rejected') {
      return HttpResponse.json(
        { error_code: 'RUN_NOT_RETRYABLE', message: 'Only failed or rejected runs can be retried.' },
        { status: 400 },
      );
    }

    const activeOnUpload = runsStore.some(
      (r) =>
        r.upload_id === original.upload_id &&
        (r.status === 'pending' || r.status === 'running'),
    );
    if (activeOnUpload) {
      return HttpResponse.json(
        { error_code: 'RUN_ALREADY_ACTIVE', message: 'An inference run is already in progress.' },
        { status: 400 },
      );
    }

    // New run starts in `running` so the spinner shows immediately on next poll.
    const newRun = makeRun(original.upload_id);
    const idx = runsStore.findIndex((r) => r.id === newRun.id);
    runsStore[idx] = { ...newRun, status: 'running', started_at: new Date().toISOString() };
    pollCounts.set(newRun.id, 1);
    return HttpResponse.json(runsStore[idx], { status: 202 });
  }),
];
