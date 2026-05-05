import { get, post } from '@/lib/api';
import type { InferenceRunOut } from '@/types/api';

export function startInference(uploadId: string): Promise<InferenceRunOut> {
  return post<InferenceRunOut>(`/v1/uploads/${uploadId}/inference`);
}

export function getInference(runId: string): Promise<InferenceRunOut> {
  return get<InferenceRunOut>(`/v1/inference/${runId}`);
}

export function listInferenceRuns(uploadId: string): Promise<InferenceRunOut[]> {
  return get<InferenceRunOut[]>(`/v1/uploads/${uploadId}/inference`);
}

export function retryRun(runId: string): Promise<InferenceRunOut> {
  return post<InferenceRunOut>(`/v1/runs/${runId}/retry`);
}
