import { get, post } from '@/lib/api';
import type { PresignResponse, UploadOut } from '@/types/api';

export interface RequestUploadBody {
  case_id: string;
  filename: string;
  file_type: string;
}

export function requestUpload(body: RequestUploadBody): Promise<PresignResponse> {
  return post<PresignResponse>('/v1/uploads/presign', body);
}

export function listUploads(caseId: string): Promise<UploadOut[]> {
  return get<UploadOut[]>(`/v1/cases/${caseId}/uploads`);
}

export function getUpload(uploadId: string): Promise<UploadOut> {
  return get<UploadOut>(`/v1/uploads/${uploadId}`);
}
