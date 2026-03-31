import { get, post } from '@/lib/api';
import type { TokenResponse, UserOut } from '@/types/api';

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
