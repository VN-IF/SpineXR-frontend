import { del, get, post, put } from '@/lib/api';
import type { CaseCreate, CaseOut, CaseStatus, CaseUpdate, PaginatedResponse } from '@/types/api';

export interface ListCasesParams {
  page?: number;
  page_size?: number;
  status?: CaseStatus | '';
  search?: string;
}

export function listCases(params?: ListCasesParams): Promise<PaginatedResponse<CaseOut>> {
  return get<PaginatedResponse<CaseOut>>('/v1/cases', { params });
}

export function getCase(id: string): Promise<CaseOut> {
  return get<CaseOut>(`/v1/cases/${id}`);
}

export function createCase(body: CaseCreate): Promise<CaseOut> {
  return post<CaseOut>('/v1/cases', body);
}

export function updateCase(id: string, body: CaseUpdate): Promise<CaseOut> {
  return put<CaseOut>(`/v1/cases/${id}`, body);
}

export function deleteCase(id: string): Promise<void> {
  return del<void>(`/v1/cases/${id}`);
}
