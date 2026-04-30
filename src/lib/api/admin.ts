import { get, patch, post } from '@/lib/api';
import type {
  AuditLogListResponse,
  UserInviteRequest,
  UserListResponse,
  UserOut,
  UserRole,
} from '@/types/api';

export interface ListUsersParams {
  page?: number;
  page_size?: number;
  role?: UserRole;
  is_active?: boolean;
}

export function listUsers(params?: ListUsersParams): Promise<UserListResponse> {
  return get<UserListResponse>('/v1/admin/users', { params });
}

export function getUser(id: string): Promise<UserOut> {
  return get<UserOut>(`/v1/admin/users/${id}`);
}

export function inviteUser(body: UserInviteRequest): Promise<UserOut> {
  return post<UserOut>('/v1/admin/users', body);
}

export function updateUserRole(id: string, role: UserRole): Promise<UserOut> {
  return patch<UserOut>(`/v1/admin/users/${id}/role`, { role });
}

export function activateUser(id: string): Promise<UserOut> {
  return patch<UserOut>(`/v1/admin/users/${id}/activate`);
}

export function deactivateUser(id: string): Promise<UserOut> {
  return patch<UserOut>(`/v1/admin/users/${id}/deactivate`);
}

export interface ListAuditLogsParams {
  page?: number;
  page_size?: number;
}

export function listAuditLogs(
  params?: ListAuditLogsParams,
): Promise<AuditLogListResponse> {
  return get<AuditLogListResponse>('/v1/admin/audit-logs', { params });
}
