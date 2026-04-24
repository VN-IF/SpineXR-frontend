# SpineXR — Product Specification (Web App)
**Version**: 1.0 — MVP  
**Audience**: Bác sĩ X-quang / Bác sĩ lâm sàng  
**Scope**: Web application only (mobile out of scope)  
**Repos**: `spinexr-frontend` · `spinexr-backend` · `spinexr-ai`

---

## 1. Tổng quan sản phẩm

### 1.1 Mục tiêu

SpineXR là công cụ hỗ trợ chẩn đoán (Clinical Decision Support) dành cho bác sĩ, giúp **tăng tốc độ đọc phim X-quang cột sống** bằng cách tự động phát hiện và định vị các tổn thương thường gặp. Kết quả AI là **gợi ý tham khảo** — bác sĩ chịu trách nhiệm hoàn toàn về chẩn đoán cuối cùng.

### 1.2 Người dùng mục tiêu (User Personas)

| Persona | Mô tả | Pain point chính |
|---|---|---|
| **Bác sĩ X-quang** | Đọc hàng chục ca/ngày, cần đánh dấu bất thường | Mất thời gian xem thủ công toàn bộ cột sống |
| **Bác sĩ lâm sàng / ngoại khoa** | Cần tra cứu nhanh kết quả X-quang của bệnh nhân | Phải chờ báo cáo từ X-quang, thiếu context trực quan |
| **Admin hệ thống** | Quản lý người dùng, kiểm tra logs | Cần dashboard đơn giản, không cần nghiệp vụ AI |

### 1.3 Disclaimer bắt buộc (non-negotiable)

> Mọi kết quả từ SpineXR **chỉ mang tính hỗ trợ tham khảo**, không thay thế chẩn đoán của bác sĩ. Bác sĩ có trách nhiệm kiểm tra và xác nhận toàn bộ kết quả trước khi đưa ra quyết định lâm sàng.

Disclaimer này phải xuất hiện ít nhất ở: trang kết quả inference, email thông báo, và trang onboarding.

---

## 2. Kiến trúc hệ thống (tổng quan)

```
┌──────────────────────────────────────────────────┐
│  Browser (Next.js / React)                       │
│  spinexr-frontend — Vercel Hobby                 │
└────────────────┬─────────────────────────────────┘
                 │  HTTPS REST / Webhook
┌────────────────▼─────────────────────────────────┐
│  API Server (FastAPI)                            │
│  spinexr-backend — VPS / Railway                 │
│  ├── Auth (JWT tự quản lý)                       │
│  ├── PostgreSQL (self-hosted / managed)          │
│  ├── S3 presigned URL generation                 │
│  └── Job dispatcher → AI service                │
└────┬───────────────────┬──────────────────────────┘
     │                   │
┌────▼────┐        ┌─────▼──────────────────────────┐
│  AWS S3  │        │  AI Service (spinexr-ai)       │
│  (images)│        │  Modal.com — Serverless GPU    │
└──────────┘        │  ├── YOLO inference            │
                    │  ├── Embedding generation      │
                    │  └── Pinecone query            │
                    └────────────────────────────────┘
```

### 2.1 Phân chia trách nhiệm theo repo

**`spinexr-frontend`** (Next.js 14+, App Router)
- Toàn bộ UI/UX
- Gọi backend qua REST API
- Hiển thị ảnh + bounding box overlay (Canvas/SVG)
- Không chứa business logic, không gọi AI trực tiếp

**`spinexr-backend`** (FastAPI + PostgreSQL)
- Auth & authorization
- Quản lý dữ liệu (Cases, Uploads, InferenceRuns)
- Dispatch job sang AI service (async)
- Nhận kết quả từ AI service (webhook hoặc polling)
- Không chứa model weights, không xử lý ảnh trực tiếp

**`spinexr-ai`** (Python, Modal.com)
- Model YOLO inference
- Embedding generation
- Pinecone upsert/query
- Trả kết quả về backend qua HTTP callback

---

## 3. Authentication & Authorization

### 3.1 Phương thức đăng nhập

- Email + Password (tự quản lý, hash bằng bcrypt)
- Password reset qua email (gửi token reset có TTL)
- **Không** có OAuth social login trong MVP

### 3.2 Roles

| Role | Quyền hạn |
|---|---|
| `doctor` | Upload ảnh, xem kết quả của case do mình tạo, ghi chú bác sĩ |
| `admin` | Tất cả quyền của `doctor` + xem tất cả cases, quản lý users |
| *(future)* `viewer` | Chỉ xem, không upload |

### 3.3 Session & Security

- JWT access token (15 phút) + refresh token (7 ngày), ký bằng secret key lưu trong env
- Refresh token lưu trong bảng `refresh_tokens` (có thể revoke)
- Authorization thực hiện ở tầng FastAPI (dependency injection), không dùng RLS database
- API key cho AI service lưu trong environment variable, không expose frontend
- Demo phase: đăng ký invite-only (admin tạo tài khoản, không có self-register)

---

## 4. Data Model

### 4.1 Schema PostgreSQL

```sql
-- Users (tự quản lý, không dùng Supabase Auth)
CREATE TABLE users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email          TEXT UNIQUE NOT NULL,
  hashed_password TEXT NOT NULL,        -- bcrypt
  full_name      TEXT,
  role           TEXT NOT NULL DEFAULT 'doctor', -- 'doctor' | 'admin'
  is_active      BOOLEAN NOT NULL DEFAULT true,
  created_at     TIMESTAMPTZ DEFAULT now(),
  updated_at     TIMESTAMPTZ DEFAULT now()
);

-- Refresh Tokens (để có thể revoke)
CREATE TABLE refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,    -- hash của refresh token
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Cases (một ca bệnh = một lần khám)
CREATE TABLE cases (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by   UUID NOT NULL REFERENCES users(id),
  patient_code TEXT UNIQUE,   -- [UPDATED] unique per system
  notes        TEXT,
  status       TEXT NOT NULL DEFAULT 'open',  -- [UPDATED]
  -- 'open' | 'completed'
  -- open    = mọi trường hợp chưa hoàn tất (mới tạo, đang upload, AI đang chạy, chờ review, review dở dang, AI failed)
  -- completed = tất cả InferenceRun của case đều là accepted hoặc rejected
  created_at   TIMESTAMPTZ DEFAULT now(),
  updated_at   TIMESTAMPTZ DEFAULT now()
);

-- Uploads (ảnh X-ray gắn với một case)  -- [UPDATED]
CREATE TABLE uploads (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id         UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  s3_key          TEXT NOT NULL,
  preview_s3_key  TEXT,             -- S3 key của ảnh preview PNG (sau khi convert DICOM)
  filename        TEXT NOT NULL,
  file_type       TEXT NOT NULL,    -- 'dicom' | 'jpeg' | 'png'
  status          TEXT NOT NULL DEFAULT 'pending',  -- [UPDATED]
  -- 'pending' = presigned URL đã cấp, chưa nhận confirm từ frontend
  -- 'ready'   = frontend confirm upload thành công lên S3
  -- 'failed'  = confirm thất bại hoặc timeout
  uploaded_at  TIMESTAMPTZ DEFAULT now()
);

-- InferenceRuns (một lần chạy AI trên một upload)  -- [UPDATED]
CREATE TABLE inference_runs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id       UUID NOT NULL REFERENCES uploads(id),
  status          TEXT NOT NULL DEFAULT 'running',  -- [UPDATED]
  -- 'running'   = đã dispatch sang AI, đang xử lý
  -- 'completed' = AI trả kết quả, chờ bác sĩ review
  -- 'accepted'  = bác sĩ chấp nhận kết quả   [UPDATED]
  -- 'rejected'  = bác sĩ từ chối kết quả     [UPDATED]
  -- 'failed'    = AI báo lỗi hoặc timeout
  result_json     JSONB,   -- raw output from AI service
  error_message   TEXT,
  started_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- AuditLogs (ai xem/tạo gì, khi nào)
CREATE TABLE audit_logs (
  id           BIGSERIAL PRIMARY KEY,
  user_id      UUID REFERENCES users(id),
  action       TEXT NOT NULL,   -- 'upload' | 'view_result' | 'add_note' | ...
  resource_id  UUID,
  metadata     JSONB,
  created_at   TIMESTAMPTZ DEFAULT now()
);
```

### 4.2 InferenceRun result_json schema

```json
{
  "model_version": "yolov9-spinexr-v1.0",
  "inference_time_ms": 340,
  "image_width": 1024,
  "image_height": 2048,
  "detections": [
    {
      "label": "disc_degeneration",
      "label_vn": "Thoái hoá đĩa đệm",
      "confidence": 0.87,
      "bbox": { "x1": 412, "y1": 800, "x2": 612, "y2": 870 },
      "vertebra": "L4-L5"
    }
  ],
}
```

---

## 5. API Contract (Backend ↔ Frontend)

Base URL: `https://api.spinexr.app/v1`  
Tất cả endpoint yêu cầu header: `Authorization: Bearer <jwt>`

### 5.0 Auth

```
POST   /auth/login              Đăng nhập → trả access_token + refresh_token
POST   /auth/refresh            Đổi refresh_token lấy access_token mới
POST   /auth/logout             Revoke refresh_token hiện tại
POST   /auth/password-reset/request   Gửi email reset password
POST   /auth/password-reset/confirm   Xác nhận token + đặt mật khẩu mới
```

Login request/response:
```json
// POST /auth/login
{ "email": "bs@hospital.vn", "password": "..." }

// Response 200
{
  "access_token": "<jwt>",
  "refresh_token": "<opaque token>",
  "token_type": "bearer",
  "expires_in": 900
}
```

### 5.1 Cases

```
POST   /cases                   Tạo case mới
GET    /cases                   Danh sách cases của user (paginated)
                                Query params: search (patient_code contains), status (open|completed), page  [UPDATED]
GET    /cases/:id               Chi tiết một case
PATCH  /cases/:id               Cập nhật notes
DELETE /cases/:id               Xoá case (soft delete)
```

### 5.2 Uploads

```
POST   /cases/:id/uploads/presign   Lấy presigned URL để upload lên S3
POST   /cases/:id/uploads/confirm   Xác nhận upload thành công → trigger inference
GET    /cases/:id/uploads           Danh sách uploads của case
GET    /uploads/:id                 Chi tiết một upload + trạng thái
```

<mark>Luồng upload:
1. Frontend gọi `POST /presign` → backend tạo Upload với `status=pending`, trả `{ upload_id, presigned_url, s3_key, expires_in }`
2. Frontend PUT file thẳng lên S3 (không qua backend)
3. Frontend gọi `POST /confirm` → backend verify file tồn tại trên S3, set `upload.status=ready`, tạo `InferenceRun` với `status=running`, dispatch job sang AI service (không polling cần thiết cho bước này)</mark>

### 5.3 Inference Runs

```
GET    /uploads/:id/runs        Danh sách runs của upload
GET    /runs/:id                Chi tiết run + result_json
POST   /runs/:id/accept         Bác sĩ chấp nhận kết quả AI → status=accepted  [UPDATED]
POST   /runs/:id/reject         Bác sĩ từ chối kết quả AI → status=rejected    [UPDATED]
POST   /runs/:id/retry          Tạo InferenceRun mới cho cùng upload (chỉ khi run hiện tại là failed hoặc rejected)  [UPDATED]
```

<mark>Khi bác sĩ accept/reject InferenceRun cuối cùng còn `completed` của một case → backend tự động set `case.status=completed` trong cùng transaction.</mark>

### 5.4 AI Service Callback (internal, không expose frontend)

```
POST   /internal/runs/:id/complete   AI service gọi khi xong (auth bằng service token)
POST   /internal/runs/:id/fail       AI service gọi khi lỗi
```

### 5.5 Admin

```
GET    /admin/users             Danh sách users
POST   /admin/users/invite      Tạo invite
PATCH  /admin/users/:id/role    Đổi role
GET    /admin/cases             Tất cả cases (admin only)
```

---

## 6. AI Service API (Backend ↔ spinexr-ai)

Backend dispatch job bằng HTTP POST sang Modal endpoint.

### 6.1 Request

```
POST https://spinexr-ai--inference.modal.run/predict
Authorization: Bearer <AI_SERVICE_TOKEN>
Content-Type: application/json

{
  "run_id": "uuid",
  "s3_key": "cases/abc/uploads/xyz.png",
  "callback_url": "https://api.spinexr.app/v1/internal/runs/uuid/complete",
  "callback_error_url": "https://api.spinexr.app/v1/internal/runs/uuid/fail"
}
```

### 6.2 Response (callback)

AI service gọi `callback_url` với body là `result_json` (schema ở mục 4.2).

### 6.3 Timeout & Retry

- Timeout inference: 60 giây
- Nếu không nhận callback sau 90 giây: backend tự mark `failed`
- Frontend cho phép retry thủ công qua `POST /runs/:id/retry`

---

## 7. Pages & Screen Flows

### 7.1 Sitemap

```
/                         Landing / Redirect to /dashboard nếu đã login
/login                    Đăng nhập
/dashboard                Danh sách cases (default page sau login)
/cases/new                Tạo case mới + upload ảnh
/cases/:id                Chi tiết case
/cases/:id/results        Xem kết quả inference (viewer + bbox)
/admin                    Admin dashboard (role: admin only)
/admin/users              Quản lý người dùng
```

### 7.2 Screen: Login (`/login`)

**Components:**
- Logo + tên sản phẩm
- Form: Email, Password
- Nút "Đăng nhập"
- Link "Quên mật khẩu" → gửi reset email
- Không có nút "Đăng ký" (invite-only)

**Behaviour:**
- Lỗi sai mật khẩu: hiển thị inline error, không tiết lộ email có tồn tại hay không
- Đăng nhập thành công → redirect `/dashboard`

### 7.3 Screen: Dashboard (`/dashboard`)

**Components:**
- Header: Logo, tên user, nút Logout
- Nút "Tạo case mới" (primary CTA)
- Bảng danh sách cases:
  - Columns: Mã ca | Ngày tạo | Số ảnh | Trạng thái | Hành động
  - <mark>Trạng thái: badge màu (`open` / `completed`)</mark>
  - Phân trang (20 cases/trang)
- Filter: theo trạng thái, tìm kiếm theo mã ca

### 7.4 Screen: Tạo case mới (`/cases/new`)

**Luồng:**

```
Step 1: Thông tin ca
  - Input: Mã ca bệnh nhân (anonymised, bắt buộc)
  - Textarea: Ghi chú ban đầu (không bắt buộc)
  - Nút "Tiếp theo"

Step 2: Upload ảnh
  - Drag-and-drop zone hoặc nút chọn file
  - Định dạng chấp nhận: DICOM (.dcm), JPEG, PNG
  - Giới hạn: tối đa 5 file/lần, mỗi file ≤ 50MB
  - Preview thumbnail nếu là JPEG/PNG
  - Progress bar per-file trong lúc upload S3
  - Nút "Bắt đầu phân tích" → confirm upload → trigger inference

Step 3: Processing
  - Màn hình chờ với spinner + thông báo "Đang phân tích..."
  - Polling status mỗi 3 giây
  - Khi done → tự redirect sang /cases/:id/results
  - Nếu error → hiển thị thông báo lỗi + nút Retry
```

### 7.5 Screen: Chi tiết case (`/cases/:id`)

**Components:**
- Header: Mã ca, ngày tạo, trạng thái tổng thể
- Tab: [Ảnh & Kết quả] [Ghi chú bác sĩ] [Lịch sử runs]
- Tab "Ảnh & Kết quả": danh sách uploads, mỗi item có link sang Results viewer
- Tab "Ghi chú bác sĩ": textarea lưu auto-save (debounce 2s)
- Tab "Lịch sử runs": thời gian, model version, trạng thái, nút xem/retry

### 7.6 Screen: Xem kết quả (`/cases/:id/results?upload=:upload_id`)

**Đây là màn hình trung tâm của sản phẩm.**

**Layout (2 cột):**

```
┌────────────────────────┬──────────────────────────┐
│   Image Viewer         │   Result Panel           │
│   (70% width)          │   (30% width)            │
│                        │                          │
│   [X-ray image with    │   Danh sách detections   │
│    bbox overlay]       │   Confidence scores      │
│                        │   Ghi chú nhanh          │
│   Zoom controls        │                          │
│   Pan                  │                          │
└────────────────────────┴──────────────────────────┘
```

**Image Viewer:**
- Hiển thị ảnh X-quang full resolution (canvas/SVG overlay)
- Bounding boxes: màu theo loại tổn thương, hiển thị label khi hover
- Controls: zoom in/out, fit-to-screen, pan (drag)
- Toggle: ẩn/hiện bbox overlay
- Nếu là DICOM: backend đã convert sang PNG để hiển thị; không cần DICOM viewer trong browser

**Result Panel:**
- **Phần Detections**: liệt kê từng detection, click để highlight bbox tương ứng
  - Tên tổn thương (tiếng Việt + tiếng Anh)
  - Vị trí đốt sống (ví dụ: L4-L5)
  - Confidence bar (màu: xanh ≥80%, vàng 60–79%, đỏ <60%)
- **Disclaimer box** (luôn hiển thị, không thể ẩn):
  > ⚠️ Kết quả này do AI tạo ra, chỉ mang tính tham khảo. Bác sĩ cần kiểm tra và xác nhận trước khi sử dụng trong chẩn đoán.

**Trạng thái khi đang chờ AI:**
- Skeleton loader cho Image Viewer
- Spinner + "Đang phân tích ảnh..." cho Result Panel
- Auto-refresh mỗi 3 giây

### 7.7 Screen: Admin (`/admin`)

**Chỉ hiển thị với role `admin`.**

**Components:**
- Thống kê tóm tắt: tổng users, tổng cases, số runs hôm nay
- Quick actions: Invite user, xem audit logs gần đây
- Link đến `/admin/users`

**`/admin/users`:**
- Bảng: Email | Họ tên | Role | Ngày tạo | Hành động
- Hành động: Đổi role, Vô hiệu hoá tài khoản
- Nút "Invite user": nhập email + tên → backend tạo tài khoản với mật khẩu tạm, gửi email hướng dẫn đổi mật khẩu

---

## 8. Xử lý DICOM

DICOM không được render trực tiếp trong browser. Luồng xử lý:

1. User upload file `.dcm` → lưu lên S3
2. Backend (hoặc AI service) convert DICOM → PNG khi trigger inference
3. PNG được lưu lại trên S3 (key riêng: `{s3_key}_preview.png`)
4. Backend trả `preview_url` (presigned) cho frontend để hiển thị
5. Metadata DICOM (nếu cần) được extract và lưu vào `uploads.metadata JSONB`

**Anonymisation bắt buộc trước khi lưu metadata:**
- Xoá/blank các field: `PatientName`, `PatientID`, `PatientBirthDate`, `PatientAddress`, `InstitutionName`
- Giữ lại: `StudyDate` (chỉ năm), `Modality`, `BodyPartExamined`, `Manufacturer`

---

## 9. Non-functional Requirements

### 9.1 Performance

| Metric | Target |
|---|---|
| Thời gian load Dashboard | < 2 giây (LCP) |
| Thời gian hiển thị ảnh X-quang | < 3 giây sau khi vào Results page |
| Thời gian inference AI (end-to-end) | < 30 giây (P90) |
| API response (non-inference) | < 500ms (P95) |

### 9.2 Availability

- Backend + Frontend: 95% uptime (phù hợp demo, không yêu cầu SLA production)
- AI service (Modal): stateless, tự scale; không có SLA cứng trong MVP

### 9.3 Security

- Tất cả traffic HTTPS
- S3 objects: private bucket, chỉ access qua presigned URL (TTL 15 phút)
- Không có dữ liệu PII bệnh nhân thật trong demo
- Secrets trong env vars, không commit vào Git
- Rate limit: 10 uploads/user/giờ (chống abuse)

### 9.4 Browser Support

- Chrome 100+, Firefox 100+, Edge 100+, Safari 15+
- Responsive: tối thiểu 1280px wide (không cần mobile responsive trong MVP)

---

## 10. Error Handling & Edge Cases

| Tình huống | Hành vi hệ thống |
|---|---|
| Upload file không đúng định dạng | Báo lỗi ngay trên frontend, không gửi lên S3 |
| File quá lớn (>50MB) | Báo lỗi ngay trên frontend |
| Upload S3 thất bại | Hiển thị lỗi + nút thử lại, không tạo InferenceRun |
| AI service timeout (>90s) | Backend mark run là `failed`, frontend hiển thị lỗi + nút Retry |
| AI service trả về 0 detections | Hiển thị "Không phát hiện tổn thương" + disclaimer, không ẩn kết quả |
| AI confidence thấp (<50%) tất cả detection | Hiển thị warning "Độ tin cậy thấp, cần kiểm tra kỹ" |
| Mất kết nối khi đang chờ kết quả | Polling tự resume khi reconnect; lưu `run_id` trong localStorage |
| User cố truy cập case của người khác | 403 Forbidden từ backend (FastAPI authorization), frontend redirect `/dashboard` |

---

## 11. Logging & Observability

### 11.1 Backend Logs (tối thiểu cho MVP)

Mỗi request log: `timestamp`, `request_id`, `user_id`, `method`, `path`, `status_code`, `duration_ms`

Events cần log rõ:
- Upload thành công/thất bại
- Inference dispatched / completed / failed
- Auth failure (số lần, IP)

### 11.2 Audit Logs (bảng `audit_logs`)

| action | Khi nào |
|---|---|
| `case.create` | Tạo case mới |
| `upload.create` | <mark>Upload ảnh thành công (confirm)</mark> |
| `inference.start` | Dispatch job AI |
| `inference.complete` | Nhận kết quả từ AI |
| <mark>`inference.fail`</mark> | <mark>AI báo lỗi hoặc timeout</mark> |
| <mark>`inference.accept`</mark> | <mark>Bác sĩ chấp nhận kết quả</mark> |
| <mark>`inference.reject`</mark> | <mark>Bác sĩ từ chối kết quả</mark> |
| `result.view` | <mark>User mở trang Results (chỉ log lần đầu per user per run)</mark> |
| `note.update` | Cập nhật ghi chú bác sĩ |

### 11.3 Health Checks

- `GET /health` → `{ status: "ok", db: "ok", timestamp }` (không cần auth)
- VPS/backend: uptime monitor đơn giản (UptimeRobot free tier)

---

## 12. Labels AI hỗ trợ phát hiện (MVP)

Dựa trên dataset VinDr-SpineXR. Danh sách nhãn MVP (mở rộng sau):

| Label (EN) | Tên tiếng Việt |
|---|---|
| `disc_degeneration` | Thoái hoá đĩa đệm |
| `vertebral_fracture` | Gãy thân đốt sống |
| `spondylolisthesis` | Trượt đốt sống |
| `osteophyte` | Gai xương |
| `disc_space_narrowing` | Hẹp khoang gian đốt |
| `foraminal_stenosis` | Hẹp lỗ ghép |
| `abnormal_disc_bulge` | Phình đĩa đệm bất thường |

---

## 13. Phân công theo repo

### Frontend (`spinexr-frontend`)

| Module | Công việc |
|---|---|
| Auth | Login page, session management, route guard |
| Dashboard | Cases list, filter, pagination |
| Case flow | Create case, upload flow, step UI |
| Results viewer | Image canvas + bbox overlay, result panel, polling |
| Admin UI | Users table, invite flow |
| Shared | Design system (components, tokens), API client layer |

### Backend (`spinexr-backend`)

| Module | Công việc |
|---|---|
| Auth | JWT issue/verify, bcrypt password hashing, refresh token rotation, password reset flow |
| Cases API | CRUD endpoints + authorization checks (owner / admin) |
| Uploads API | Presign, confirm, S3 integration |
| Inference | Dispatch to AI, callback handler, polling endpoint |
| Admin API | User management endpoints |
| DICOM | Convert DICOM → PNG (via pydicom), anonymise metadata |
| Logging | Request logging middleware, audit log writer |

### AI (`spinexr-ai`)

| Module | Công việc |
|---|---|
| Inference | Load YOLO model, preprocess image, run detection |
| Postprocess | Parse boxes, compute confidence, map to vertebra labels |
| Embedding | Extract backbone features, generate case embedding |
| Pinecone | Upsert embedding sau mỗi inference (để làm giàu tập tham chiếu); query similar cases nội bộ để cải thiện kết quả — không trả về frontend |
| Callback | Send result/error to backend callback URL |
| Modal deploy | Function definition, GPU config, cold start optimisation |

---

## 14. Môi trường

| Env | Frontend | Backend | AI |
|---|---|---|---|
| **Development** | `localhost:3000` | `localhost:8000` | Modal dev environment |
| **Staging** | Vercel preview URL | Railway / VPS staging | Modal staging function |
| **Production** | `spinexr.app` (Vercel) | `api.spinexr.app` | Modal production function |

Mỗi môi trường có bộ env vars độc lập (S3 bucket riêng, PostgreSQL database riêng cho dev/prod).

---

## 15. Out of scope (MVP)

Các tính năng **không** build trong MVP, để tránh scope creep:

- Mobile app (Flutter)
- Export báo cáo PDF
- Tích hợp HIS/PACS thật
- Tính năng so sánh ảnh trước/sau (follow-up)
- Notification real-time (WebSocket/SSE) — dùng polling
- Multi-language (chỉ tiếng Việt)
- Thanh toán / subscription
- Self-registration (chỉ invite-only)

---

*Tài liệu này là living spec — cập nhật khi có thay đổi yêu cầu. Mọi thay đổi lớn cần đồng thuận từ cả 3 team leads.*