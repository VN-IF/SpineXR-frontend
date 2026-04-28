// ── Auth ──────────────────────────────────────────────────────────────────────

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
}

export interface UserOut {
  id: string;
  email: string;
  full_name: string | null;
  role: 'doctor' | 'admin';
  is_active: boolean;
  created_at: string;
}

// ── Pagination ────────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

// ── Cases ─────────────────────────────────────────────────────────────────────

export type CaseStatus = 'open' | 'completed';

export interface CaseOut {
  id: string;
  created_by: string;
  patient_code: string | null;
  notes: string | null;
  status: CaseStatus;
  upload_count: number;
  created_at: string;
  updated_at: string;
}

export interface CaseCreate {
  patient_code?: string;
  notes?: string;
}

export interface CaseUpdate {
  patient_code?: string;
  notes?: string;
}

// ── Uploads ───────────────────────────────────────────────────────────────────

export interface UploadOut {
  id: string;
  case_id: string;
  s3_key: string;
  filename: string;
  file_type: string;
  status: string;
  uploaded_at: string;
  presigned_get_url: string;
}

export interface PresignResponse {
  upload_id: string;
  url: string;
  fields: Record<string, string>;
}

// ── Inference ─────────────────────────────────────────────────────────────────

export type InferenceStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface InferenceRunOut {
  id: string;
  upload_id: string;
  status: InferenceStatus;
  result_json: unknown | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

// ── Generic API error ─────────────────────────────────────────────────────────

export interface ApiError {
  detail: string;
}

// ── Password reset ────────────────────────────────────────────────────────────

export type PasswordResetErrorCode = 'RESET_TOKEN_EXPIRED' | 'INVALID_RESET_TOKEN';

export interface PasswordResetError {
  error_code: PasswordResetErrorCode;
  message: string;
}

export interface PasswordResetRequestBody {
  email: string;
}

export interface PasswordResetConfirmBody {
  token: string;
  new_password: string;
}

export interface MessageResponse {
  message: string;
}
