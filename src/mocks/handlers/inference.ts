import { http, HttpResponse } from 'msw';
import type { InferenceRunOut } from '@/types/api';
import { mockInferenceRuns, SPINE_PATHOLOGY_RESULTS } from '../fixtures/inference';
import { delay } from '../delay';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

const runsStore: InferenceRunOut[] = [...mockInferenceRuns];
let nextRunId = runsStore.length + 1;

// Tracks how many times GET /v1/inference/:runId has been called per run
const pollCounts = new Map<string, number>();

export const inferenceHandlers = [
  http.post(`${BASE}/v1/uploads/:uploadId/inference`, async ({ params }) => {
    await delay(400);
    const runId = `run-${nextRunId++}`;
    const now = new Date().toISOString();
    const newRun: InferenceRunOut = {
      id: runId,
      upload_id: params.uploadId as string,
      status: 'pending',
      result_json: null,
      error_message: null,
      started_at: null,
      completed_at: null,
      created_at: now,
    };
    runsStore.push(newRun);
    pollCounts.set(runId, 0);
    return HttpResponse.json(newRun, { status: 201 });
  }),

  http.get(`${BASE}/v1/uploads/:uploadId/inference`, async ({ params }) => {
    await delay(300);
    const runs = runsStore.filter((r) => r.upload_id === params.uploadId);
    return HttpResponse.json(runs);
  }),

  // Polling endpoint — each call advances the state machine:
  //   call 1 → running (800 ms, worker just picked it up)
  //   call 2+ → completed (800 ms, results ready)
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
      // First poll: transition to running
      const updated: InferenceRunOut = { ...run, status: 'running', started_at: now };
      runsStore[index] = updated;
      return HttpResponse.json(updated);
    }

    // Second+ poll: mark completed with realistic YOLO detections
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
];
