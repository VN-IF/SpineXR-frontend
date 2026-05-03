import { http, HttpResponse } from 'msw';
import type { InferenceRunOut } from '@/types/api';
import { SPINE_PATHOLOGY_RESULTS } from '../fixtures/inference';
import { counters, runsStore } from '../state';
import { delay } from '../delay';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

// Tracks how many times a polling endpoint has been hit per run, to advance
// pending → running → completed without needing a real worker.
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
  http.post(`${BASE}/v1/uploads/:uploadId/inference`, async ({ params }) => {
    await delay(400);
    const run = makeRun(params.uploadId as string);
    return HttpResponse.json(run, { status: 201 });
  }),

  http.get(`${BASE}/v1/uploads/:uploadId/inference`, async ({ params }) => {
    await delay(300);
    const runs = runsStore.filter((r) => r.upload_id === params.uploadId);
    return HttpResponse.json(runs);
  }),

  // Polling endpoint — each call advances the state machine:
  //   call 1 → running (worker just picked it up)
  //   call 2+ → completed (results ready)
  http.get(`${BASE}/v1/inference/:runId`, async ({ params }) => {
    await delay(800);
    const runId = params.runId as string;
    const index = runsStore.findIndex((r) => r.id === runId);
    if (index === -1) return HttpResponse.json({ detail: 'Run not found' }, { status: 404 });

    const callCount = (pollCounts.get(runId) ?? 0) + 1;
    pollCounts.set(runId, callCount);

    const run = runsStore[index];
    const now = new Date().toISOString();

    if (callCount === 1) {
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
      result_json: { detections: detectionSet },
    };
    runsStore[index] = completed;
    return HttpResponse.json(completed);
  }),

  // Retry: only allowed for runs in a terminal failure state. Creates a new
  // run for the same upload, leaves the old run untouched.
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

    // Make the new run appear "in flight" right away so the next polling
    // refetch shows the running spinner without waiting for an extra tick.
    const newRun = makeRun(original.upload_id);
    const idx = runsStore.findIndex((r) => r.id === newRun.id);
    runsStore[idx] = { ...newRun, status: 'running', started_at: new Date().toISOString() };
    pollCounts.set(newRun.id, 1);
    return HttpResponse.json(runsStore[idx], { status: 202 });
  }),
];
