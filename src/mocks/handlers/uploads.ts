import { http, HttpResponse } from 'msw';
import type { PresignResponse, UploadOut } from '@/types/api';
import { mockUploads } from '../fixtures/uploads';
import { delay } from '../delay';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

const uploadsStore: UploadOut[] = [...mockUploads];
let nextUploadId = uploadsStore.length + 1;

export const uploadsHandlers = [
  // Simulate S3 presign round-trip latency
  http.post(`${BASE}/v1/uploads/presign`, async ({ request }) => {
    await delay(600);
    const body = (await request.json()) as { case_id: string; filename: string; file_type: string };
    const uploadId = `upload-${nextUploadId++}`;
    const now = new Date().toISOString();

    // Add the upload record to the store so subsequent GETs see it
    const newUpload: UploadOut = {
      id: uploadId,
      case_id: body.case_id,
      s3_key: `uploads/${body.case_id}/${body.filename}`,
      filename: body.filename,
      file_type: body.file_type,
      status: 'ready',
      uploaded_at: now,
      presigned_get_url: `https://mock-s3.spinexr.local/uploads/${body.case_id}/${body.filename}`,
    };
    uploadsStore.push(newUpload);

    const response: PresignResponse = {
      upload_id: uploadId,
      url: `https://mock-s3.spinexr.local/upload`,
      fields: {
        key: newUpload.s3_key,
        'Content-Type': body.file_type,
        'x-amz-algorithm': 'AWS4-HMAC-SHA256',
        'x-amz-credential': 'MOCK_KEY/20240201/us-east-1/s3/aws4_request',
        'x-amz-date': now.replace(/[-:]/g, '').split('.')[0] + 'Z',
        policy: btoa(JSON.stringify({ expiration: '2099-12-31T23:59:59Z' })),
        'x-amz-signature': 'mock-signature',
      },
    };
    return HttpResponse.json(response, { status: 201 });
  }),

  http.get(`${BASE}/v1/cases/:caseId/uploads`, async ({ params }) => {
    await delay(300);
    const uploads = uploadsStore.filter((u) => u.case_id === params.caseId);
    return HttpResponse.json(uploads);
  }),

  http.get(`${BASE}/v1/uploads/:id`, async ({ params }) => {
    await delay(250);
    const found = uploadsStore.find((u) => u.id === params.id);
    if (!found) return HttpResponse.json({ detail: 'Upload not found' }, { status: 404 });
    return HttpResponse.json(found);
  }),
];
