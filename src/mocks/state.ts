// Shared in-memory state for MSW handlers. Any handler that mutates a row
// (uploads.create, inference.retry, etc.) must mutate the array exported here
// so other handlers see the change — e.g. the uploads handler computes
// `latest_run` by reading the runs store.

import type { InferenceRunOut, InferenceRunSummary, UploadOut } from '@/types/api';
import { mockUploads } from './fixtures/uploads';
import { mockInferenceRuns } from './fixtures/inference';

export const uploadsStore: Omit<UploadOut, 'latest_run'>[] = [...mockUploads];
export const runsStore: InferenceRunOut[] = [...mockInferenceRuns];

export const counters = {
  upload: uploadsStore.length + 1,
  run: runsStore.length + 1,
};

export function getLatestRunForUpload(uploadId: string): InferenceRunOut | null {
  let latest: InferenceRunOut | null = null;
  for (const run of runsStore) {
    if (run.upload_id !== uploadId) continue;
    if (!latest || run.created_at > latest.created_at) latest = run;
  }
  return latest;
}

export function toRunSummary(run: InferenceRunOut | null): InferenceRunSummary | null {
  if (!run) return null;
  return {
    id: run.id,
    status: run.status,
    error_message: run.error_message,
    started_at: run.started_at,
    completed_at: run.completed_at,
  };
}

export function withLatestRun(upload: Omit<UploadOut, 'latest_run'>): UploadOut {
  return { ...upload, latest_run: toRunSummary(getLatestRunForUpload(upload.id)) };
}
