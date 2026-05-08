import { get, post } from '@/lib/api';
import type { InferenceRunOut } from '@/types/api';

export function getRun(runId: string): Promise<InferenceRunOut> {
  return get<InferenceRunOut>(`/v1/runs/${runId}`);
}

export function listRuns(uploadId: string): Promise<InferenceRunOut[]> {
  return get<InferenceRunOut[]>(`/v1/uploads/${uploadId}/runs`);
}

export function retryRun(runId: string): Promise<InferenceRunOut> {
  return post<InferenceRunOut>(`/v1/runs/${runId}/retry`);
}

export function acceptRun(runId: string): Promise<InferenceRunOut> {
  return post<InferenceRunOut>(`/v1/runs/${runId}/accept`);
}

export function rejectRun(runId: string): Promise<InferenceRunOut> {
  return post<InferenceRunOut>(`/v1/runs/${runId}/reject`);
}
