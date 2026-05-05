import { get, post } from '@/lib/api';
import type {
  ConfirmUploadRequest,
  PresignRequest,
  PresignResponse,
  PreviewUrlResponse,
  UploadOut,
} from '@/types/api';

export function requestPresign(
  caseId: string,
  body: PresignRequest,
): Promise<PresignResponse> {
  return post<PresignResponse>(`/v1/cases/${caseId}/uploads/presign`, body);
}

export function confirmUpload(
  caseId: string,
  body: ConfirmUploadRequest,
): Promise<UploadOut> {
  return post<UploadOut>(`/v1/cases/${caseId}/uploads/confirm`, body);
}

export function listUploads(caseId: string): Promise<UploadOut[]> {
  return get<UploadOut[]>(`/v1/cases/${caseId}/uploads`);
}

export function getUpload(uploadId: string): Promise<UploadOut> {
  return get<UploadOut>(`/v1/uploads/${uploadId}`);
}

export function refreshPreviewUrl(uploadId: string): Promise<PreviewUrlResponse> {
  return get<PreviewUrlResponse>(`/v1/uploads/${uploadId}/preview-url`);
}
