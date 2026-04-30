import { get, post } from '@/lib/api';
import type {
  InviteAcceptRequest,
  MessageResponse,
  PasswordResetConfirmBody,
  PasswordResetRequestBody,
  TokenResponse,
  UserOut,
} from '@/types/api';

export interface LoginBody {
  email: string;
  password: string;
}

export function login(body: LoginBody): Promise<TokenResponse> {
  return post<TokenResponse>('/v1/auth/login', body);
}

export function getMe(): Promise<UserOut> {
  return get<UserOut>('/v1/auth/me');
}

export function requestPasswordReset(
  body: PasswordResetRequestBody,
): Promise<MessageResponse> {
  return post<MessageResponse>('/v1/auth/password-reset/request', body);
}

export function confirmPasswordReset(
  body: PasswordResetConfirmBody,
): Promise<MessageResponse> {
  return post<MessageResponse>('/v1/auth/password-reset/confirm', body);
}

export function acceptInvite(body: InviteAcceptRequest): Promise<MessageResponse> {
  return post<MessageResponse>('/v1/auth/invite/accept', body);
}
