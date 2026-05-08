import { http, HttpResponse } from 'msw';
import type { PresignResponse, UploadOut } from '@/types/api';
import { counters, runsStore, uploadsStore, withLatestRun } from '../state';
import { delay } from '../delay';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';
const S3_MOCK_HOST = 'https://mock-s3.spinexr.local';

const ALLOWED_EXT = /\.(dcm|jpe?g|png)$/i;
const MAX_UPLOADS_PER_CASE = 5;

// Pending presigns awaiting /confirm. Key: upload_id.
const pendingPresigns = new Map<
  string,
  { caseId: string; filename: string; fileType: string; s3Key: string }
>();

// Stores the actual file blob keyed by s3_key. Doubles as the "received"
// tracker for the confirm step and the source for GET requests so the results
// page can render the image the user just uploaded.
const s3Blobs = new Map<string, { blob: Blob; contentType: string }>();

function inferContentType(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.dcm')) return 'application/dicom';
  if (lower.endsWith('.png')) return 'image/png';
  return 'image/jpeg';
}

export const uploadsHandlers = [
  // ── Per-case presign ──────────────────────────────────────────────────────
  http.post(`${BASE}/v1/cases/:caseId/uploads/presign`, async ({ params, request }) => {
    await delay(250);
    const caseId = params.caseId as string;
    const body = (await request.json()) as { filename: string; file_type: string };

    if (!ALLOWED_EXT.test(body.filename)) {
      return HttpResponse.json(
        { error_code: 'INVALID_FILE_TYPE', message: 'Only .dcm, .jpg, .jpeg, .png are allowed.' },
        { status: 400 },
      );
    }

    const existingForCase = uploadsStore.filter((u) => u.case_id === caseId).length;
    if (existingForCase >= MAX_UPLOADS_PER_CASE) {
      return HttpResponse.json(
        { error_code: 'UPLOAD_LIMIT_REACHED', message: 'Case has reached the 5-image limit.' },
        { status: 400 },
      );
    }

    const uploadId = `upload-${counters.upload++}`;
    const s3Key = `cases/${caseId}/${uploadId}/${body.filename}`;
    const contentType = inferContentType(body.filename);

    pendingPresigns.set(uploadId, {
      caseId,
      filename: body.filename,
      fileType: body.file_type,
      s3Key,
    });

    const response: PresignResponse = {
      upload_id: uploadId,
      presigned_url: `${S3_MOCK_HOST}/upload`,
      fields: {
        key: s3Key,
        'Content-Type': contentType,
        'x-amz-algorithm': 'AWS4-HMAC-SHA256',
        'x-amz-credential': 'MOCK_KEY/20240501/us-east-1/s3/aws4_request',
        'x-amz-date': new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
        policy: btoa(JSON.stringify({ expiration: '2099-12-31T23:59:59Z' })),
        'x-amz-signature': 'mock-signature',
      },
      s3_key: s3Key,
      expires_in: 900,
    };
    return HttpResponse.json(response, { status: 201 });
  }),

  // ── S3 multipart upload mock ──────────────────────────────────────────────
  // Captures both the key and the actual file blob so a later GET on the
  // preview URL can echo it back (otherwise the results viewer has nothing
  // to draw and shows "Preview unavailable").
  http.post(`${S3_MOCK_HOST}/upload`, async ({ request }) => {
    await delay(400);
    const form = await request.formData();
    const key = form.get('key');
    const file = form.get('file');
    if (typeof key === 'string' && file instanceof File) {
      s3Blobs.set(key, {
        blob: file,
        contentType: file.type || inferContentType(file.name),
      });
    }
    return new HttpResponse(null, { status: 204 });
  }),

  // ── S3 GET (mock bucket fetch) ────────────────────────────────────────────
  // Anything under the mock S3 host *except* the /upload endpoint is treated
  // as a bucket read. Returns the previously captured blob with permissive
  // CORS so <img crossOrigin="anonymous"> can draw it onto a canvas without
  // tainting it.
  http.get(/^https:\/\/mock-s3\.spinexr\.local\/(?!upload$).+/i, async ({ request }) => {
    const url = new URL(request.url);
    const key = decodeURIComponent(url.pathname.replace(/^\//, ''));
    const stored = s3Blobs.get(key);
    if (!stored) {
      return new HttpResponse(null, { status: 404 });
    }
    return new HttpResponse(stored.blob, {
      status: 200,
      headers: {
        'Content-Type': stored.contentType,
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      },
    });
  }),

  // ── Confirm + trigger inference ──────────────────────────────────────────
  http.post(`${BASE}/v1/cases/:caseId/uploads/confirm`, async ({ params, request }) => {
    await delay(300);
    const caseId = params.caseId as string;
    const body = (await request.json()) as { upload_id: string };
    const pending = pendingPresigns.get(body.upload_id);
    if (!pending || pending.caseId !== caseId) {
      return HttpResponse.json({ detail: 'Upload not found' }, { status: 404 });
    }
    if (!s3Blobs.has(pending.s3Key)) {
      return HttpResponse.json(
        { error_code: 'S3_OBJECT_MISSING', message: 'Upload to S3 was not completed.' },
        { status: 400 },
      );
    }

    const existingActive = runsStore.some(
      (r) =>
        r.upload_id === body.upload_id &&
        (r.status === 'pending' || r.status === 'running'),
    );
    if (existingActive) {
      return HttpResponse.json(
        { error_code: 'RUN_ALREADY_ACTIVE', message: 'An inference run is already in progress.' },
        { status: 400 },
      );
    }

    const previewUrl =
      pending.filename.toLowerCase().endsWith('.dcm')
        ? null
        : `${S3_MOCK_HOST}/${pending.s3Key}`;

    const upload: Omit<UploadOut, 'latest_run'> = {
      id: body.upload_id,
      case_id: caseId,
      s3_key: pending.s3Key,
      filename: pending.filename,
      file_type: pending.fileType,
      status: 'ready',
      uploaded_at: new Date().toISOString(),
      preview_url: previewUrl,
    };
    uploadsStore.push(upload);
    pendingPresigns.delete(body.upload_id);

    // Trigger inference immediately.
    runsStore.push({
      id: `run-${counters.run++}`,
      upload_id: body.upload_id,
      status: 'running',
      result_json: null,
      error_message: null,
      started_at: new Date().toISOString(),
      completed_at: null,
      created_at: new Date().toISOString(),
    });

    return HttpResponse.json(withLatestRun(upload), { status: 201 });
  }),

  // ── Existing read endpoints ──────────────────────────────────────────────
  http.get(`${BASE}/v1/cases/:caseId/uploads`, async ({ params }) => {
    await delay(300);
    const uploads = uploadsStore
      .filter((u) => u.case_id === params.caseId)
      .map(withLatestRun);
    return HttpResponse.json(uploads);
  }),

  http.get(`${BASE}/v1/uploads/:id`, async ({ params }) => {
    await delay(250);
    const found = uploadsStore.find((u) => u.id === params.id);
    if (!found) return HttpResponse.json({ detail: 'Upload not found' }, { status: 404 });
    return HttpResponse.json(withLatestRun(found));
  }),

  // Refresh expired preview URL (BE-08). Returns the same URL for the mock —
  // a real BE would re-sign with a fresh expiry.
  http.get(`${BASE}/v1/uploads/:id/preview-url`, async ({ params }) => {
    await delay(150);
    const found = uploadsStore.find((u) => u.id === params.id);
    if (!found || !found.preview_url) {
      return HttpResponse.json({ detail: 'Preview not available' }, { status: 404 });
    }
    return HttpResponse.json({ preview_url: found.preview_url, expires_in: 900 });
  }),
];
