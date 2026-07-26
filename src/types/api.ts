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
  patient_code: string;
  notes?: string | null;
}

export interface CaseUpdate {
  notes?: string | null;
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
  preview_url: string | null;
  latest_run: InferenceRunSummary | null;
}

export interface PresignRequest {
  filename: string;
  file_type: string;
}

export interface PresignResponse {
  upload_id: string;
  presigned_url: string;
  fields: Record<string, string>;
  s3_key: string;
  expires_in: number;
}

export interface ConfirmUploadRequest {
  upload_id: string;
}

export interface PreviewUrlResponse {
  preview_url: string;
  expires_in: number;
}

export type UploadErrorCode =
  | 'INVALID_FILE_TYPE'
  | 'S3_OBJECT_MISSING'
  | 'UPLOAD_LIMIT_REACHED'
  | 'RUN_ALREADY_ACTIVE';

export interface UploadError {
  error_code: UploadErrorCode;
  message: string;
}

// ── Inference ─────────────────────────────────────────────────────────────────

export type InferenceStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'accepted'
  | 'rejected';

export interface InferenceRunSummary {
  id: string;
  status: InferenceStatus;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
}

export interface BBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type Vertebra = 'Cervical' | 'Thoracic' | 'Lumbar' | 'Sacrum';

export interface Detection {
  label: string;
  label_vn?: string | null;
  label_fr?: string | null;
  confidence: number;
  bbox: BBox;
  vertebra?: Vertebra | null;
}

export interface ResultJson {
  model_version: string;
  inference_time_ms: number;
  image_width: number;
  image_height: number;
  detections: Detection[];
}

export interface InferenceRunOut {
  id: string;
  upload_id: string;
  status: InferenceStatus;
  result_json: ResultJson | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export type InferenceErrorCode =
  | 'RUN_NOT_RETRYABLE'
  | 'RUN_NOT_ACCEPTABLE'
  | 'RUN_NOT_REJECTABLE'
  | 'RUN_ALREADY_ACTIVE';

export interface InferenceError {
  error_code: InferenceErrorCode;
  message: string;
}

// ── Trial (Phase 1) ───────────────────────────────────────────────────────────
// Ephemeral doctor-trial flow. Nothing here is persisted client-side except the
// in-memory session (see useTrialSession). The `/v1/trial/infer` endpoint returns
// the ResultJson shape FLAT (top-level fields), which is exactly `ResultJson`.

export type TrialLanguage = 'vi' | 'en' | 'fr';

export interface TrialChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface TrialChatRequest {
  result_json: ResultJson;
  history: TrialChatMessage[];
  message: string;
  language: TrialLanguage;
}

export interface TrialReportRequest {
  result_json: ResultJson;
  language: TrialLanguage;
}

export interface TrialReportResponse {
  text: string;
  verdict: Record<string, unknown>;
}

export interface TrialFeedbackRequest {
  rating: number; // 1..5
  comment?: string | null;
}

export interface TrialFeedbackOut {
  id: string;
  rating: number;
  created_at: string;
}

// Error codes surfaced by the trial endpoints (backend `error_code` field).
export type TrialErrorCode =
  | 'DEID_INCIDENT'
  | 'FILE_TOO_LARGE'
  | 'AI_DISPATCH_FAILED'
  | 'AI_TIMEOUT'
  | 'AI_INFERENCE_FAILED'
  | 'AI_INVALID_RESPONSE';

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

// ── Invite / Accept invite ────────────────────────────────────────────────────

export type InviteErrorCode = 'INVITE_TOKEN_EXPIRED' | 'INVALID_INVITE_TOKEN';

export interface InviteError {
  error_code: InviteErrorCode;
  message: string;
}

export interface InviteAcceptRequest {
  token: string;
  password: string;
}

// ── Admin: users ──────────────────────────────────────────────────────────────

export type UserRole = 'doctor' | 'admin';

export interface UserListResponse {
  items: UserOut[];
  total: number;
  page: number;
  page_size: number;
}

export interface UserInviteRequest {
  email: string;
  full_name: string;
}

export interface UserUpdateRoleRequest {
  role: UserRole;
}

export type AdminUserErrorCode =
  | 'EMAIL_TAKEN'
  | 'LAST_ADMIN'
  | 'CANNOT_MODIFY_SELF_ROLE'
  | 'CANNOT_DEACTIVATE_SELF';

export interface AdminUserError {
  error_code: AdminUserErrorCode;
  message: string;
}

// ── Admin: audit logs ─────────────────────────────────────────────────────────

export type AuditAction =
  | 'ACTION_USER_INVITE'
  | 'ACTION_USER_ROLE_UPDATE'
  | 'ACTION_USER_DEACTIVATE'
  | 'ACTION_USER_ACTIVATE';

export interface AuditLogOut {
  id: string;
  user_id: string;
  action: AuditAction | string;
  resource_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface AuditLogListResponse {
  items: AuditLogOut[];
  total: number;
  page: number;
  page_size: number;
}
