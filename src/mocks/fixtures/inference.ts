import type { Detection, InferenceRunOut, ResultJson } from '@/types/api';

const DEFAULT_MODEL = 'yolov8m-spinexr-v0.1';
const DEFAULT_IMAGE_W = 512;
const DEFAULT_IMAGE_H = 768;

function box(x1: number, y1: number, x2: number, y2: number) {
  return { x1, y1, x2, y2 };
}

// 7-class detection sets matching VinDr-SpineXR labels (see FE-06 spec).
// Coordinates are pixel positions inside a 512x768 reference image.
export const SPINE_PATHOLOGY_RESULTS: Detection[][] = [
  // [0] Multi-level disc + osteophytes
  [
    { label: 'Disc space narrowing', confidence: 0.92, bbox: box(180, 280, 320, 330) },
    { label: 'Disc space narrowing', confidence: 0.84, bbox: box(178, 360, 322, 408) },
    { label: 'Osteophytes', confidence: 0.61, bbox: box(160, 220, 200, 268) },
  ],
  // [1] Spondylolysthesis + foraminal stenosis
  [
    { label: 'Spondylolysthesis', confidence: 0.89, bbox: box(190, 380, 330, 460) },
    { label: 'Foraminal stenosis', confidence: 0.76, bbox: box(195, 470, 320, 530) },
  ],
  // [2] Vertebral collapse (single)
  [
    { label: 'Vertebral collapse', confidence: 0.94, bbox: box(170, 250, 320, 320) },
  ],
  // [3] Multi-level disc + spondylolisthesis
  [
    { label: 'Disc space narrowing', confidence: 0.88, bbox: box(180, 320, 320, 380) },
    { label: 'Spondylolysthesis', confidence: 0.72, bbox: box(185, 400, 325, 480) },
    { label: 'Disc space narrowing', confidence: 0.65, bbox: box(178, 400, 322, 450) },
  ],
  // [4] Surgical implant + disc narrowing
  [
    { label: 'Surgical implant', confidence: 0.97, bbox: box(170, 330, 330, 430) },
    { label: 'Disc space narrowing', confidence: 0.58, bbox: box(180, 440, 322, 490) },
  ],
  // [5] Diffuse osteophytes
  [
    { label: 'Osteophytes', confidence: 0.91, bbox: box(150, 200, 200, 600) },
    { label: 'Other lesions', confidence: 0.87, bbox: box(150, 580, 360, 670) },
  ],
  // [6] Foraminal stenosis L5-S1
  [
    { label: 'Foraminal stenosis', confidence: 0.96, bbox: box(190, 460, 322, 540) },
    { label: 'Disc space narrowing', confidence: 0.79, bbox: box(180, 450, 322, 510) },
  ],
  // [7] Spondylolysthesis (low confidence)
  [
    { label: 'Spondylolysthesis', confidence: 0.83, bbox: box(190, 360, 330, 432) },
    { label: 'Disc space narrowing', confidence: 0.42, bbox: box(180, 420, 322, 470) },
  ],
  // [8] Multiple vertebral collapses
  [
    { label: 'Vertebral collapse', confidence: 0.90, bbox: box(170, 230, 320, 290) },
    { label: 'Vertebral collapse', confidence: 0.85, bbox: box(170, 300, 320, 358) },
    { label: 'Other lesions', confidence: 0.43, bbox: box(140, 180, 360, 600) },
  ],
  // [9] Severe degeneration
  [
    { label: 'Other lesions', confidence: 0.93, bbox: box(120, 180, 380, 620) },
    { label: 'Disc space narrowing', confidence: 0.78, bbox: box(180, 350, 322, 410) },
  ],
  // [10] Mixed lesions
  [
    { label: 'Other lesions', confidence: 0.88, bbox: box(165, 290, 320, 370) },
    { label: 'Vertebral collapse', confidence: 0.71, bbox: box(170, 280, 320, 360) },
  ],
  // [11] Failed back surgery
  [
    { label: 'Disc space narrowing', confidence: 0.90, bbox: box(180, 440, 320, 500) },
    { label: 'Surgical implant', confidence: 0.95, bbox: box(170, 340, 330, 440) },
    { label: 'Other lesions', confidence: 0.62, bbox: box(180, 430, 320, 490) },
  ],
];

function makeResult(detections: Detection[], inferenceMs = 850): ResultJson {
  return {
    model_version: DEFAULT_MODEL,
    inference_time_ms: inferenceMs,
    image_width: DEFAULT_IMAGE_W,
    image_height: DEFAULT_IMAGE_H,
    detections,
  };
}

export const mockInferenceRuns: InferenceRunOut[] = [
  // ── Case-1 / upload-1 — multi-run history ─────────────────────────────────
  {
    id: 'run-1',
    upload_id: 'upload-1',
    status: 'rejected',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[7], 920),
    error_message: null,
    started_at: '2024-02-01T09:10:00Z',
    completed_at: '2024-02-01T09:10:45Z',
    created_at: '2024-02-01T09:10:00Z',
  },
  {
    id: 'run-1b',
    upload_id: 'upload-1',
    status: 'failed',
    result_json: null,
    error_message: 'Model timeout after 30s',
    started_at: '2024-02-01T09:12:00Z',
    completed_at: '2024-02-01T09:12:30Z',
    created_at: '2024-02-01T09:12:00Z',
  },
  {
    id: 'run-1c',
    upload_id: 'upload-1',
    status: 'accepted',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[0], 740),
    error_message: null,
    started_at: '2024-02-01T09:15:00Z',
    completed_at: '2024-02-01T09:15:48Z',
    created_at: '2024-02-01T09:15:00Z',
  },

  // ── upload-3 ──────────────────────────────────────────────────────────────
  {
    id: 'run-2',
    upload_id: 'upload-3',
    status: 'accepted',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[1]),
    error_message: null,
    started_at: '2024-02-03T10:40:00Z',
    completed_at: '2024-02-03T10:41:10Z',
    created_at: '2024-02-03T10:40:00Z',
  },

  // ── case-3 (completed) — upload-6 ─────────────────────────────────────────
  {
    id: 'run-3',
    upload_id: 'upload-6',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[2]),
    error_message: null,
    started_at: '2024-02-06T08:05:00Z',
    completed_at: '2024-02-06T08:05:52Z',
    created_at: '2024-02-06T08:05:00Z',
  },

  // ── case-5 — upload-10, upload-11 ─────────────────────────────────────────
  {
    id: 'run-4',
    upload_id: 'upload-10',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[3]),
    error_message: null,
    started_at: '2024-02-10T10:00:00Z',
    completed_at: '2024-02-10T10:01:05Z',
    created_at: '2024-02-10T10:00:00Z',
  },
  {
    id: 'run-5',
    upload_id: 'upload-11',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[1]),
    error_message: null,
    started_at: '2024-02-10T10:03:00Z',
    completed_at: '2024-02-10T10:03:48Z',
    created_at: '2024-02-10T10:03:00Z',
  },

  // ── case-7 — upload-15, upload-16 ─────────────────────────────────────────
  {
    id: 'run-6',
    upload_id: 'upload-15',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[9]),
    error_message: null,
    started_at: '2024-02-14T09:00:00Z',
    completed_at: '2024-02-14T09:01:10Z',
    created_at: '2024-02-14T09:00:00Z',
  },
  {
    id: 'run-7',
    upload_id: 'upload-16',
    status: 'rejected',
    result_json: makeResult([]),
    error_message: null,
    started_at: '2024-02-14T09:03:00Z',
    completed_at: '2024-02-14T09:03:55Z',
    created_at: '2024-02-14T09:03:00Z',
  },

  // ── case-10 — upload-21, upload-22 ────────────────────────────────────────
  {
    id: 'run-8',
    upload_id: 'upload-21',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[2]),
    error_message: null,
    started_at: '2024-02-21T09:05:00Z',
    completed_at: '2024-02-21T09:05:58Z',
    created_at: '2024-02-21T09:05:00Z',
  },
  {
    id: 'run-9',
    upload_id: 'upload-22',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[8]),
    error_message: null,
    started_at: '2024-02-21T09:07:00Z',
    completed_at: '2024-02-21T09:07:44Z',
    created_at: '2024-02-21T09:07:00Z',
  },

  // ── case-12 — upload-25 (failed), upload-26 ───────────────────────────────
  {
    id: 'run-10',
    upload_id: 'upload-25',
    status: 'failed',
    result_json: null,
    error_message: 'Image quality insufficient for analysis. Please re-upload with higher resolution.',
    started_at: '2024-02-25T08:35:00Z',
    completed_at: '2024-02-25T08:35:20Z',
    created_at: '2024-02-25T08:35:00Z',
  },
  {
    id: 'run-11',
    upload_id: 'upload-26',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[4]),
    error_message: null,
    started_at: '2024-02-25T08:40:00Z',
    completed_at: '2024-02-25T08:40:52Z',
    created_at: '2024-02-25T08:40:00Z',
  },

  // ── case-14 — upload-30, upload-31 ────────────────────────────────────────
  {
    id: 'run-12',
    upload_id: 'upload-30',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[5]),
    error_message: null,
    started_at: '2024-02-29T10:05:00Z',
    completed_at: '2024-02-29T10:06:00Z',
    created_at: '2024-02-29T10:05:00Z',
  },
  {
    id: 'run-13',
    upload_id: 'upload-31',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[5]),
    error_message: null,
    started_at: '2024-02-29T10:08:00Z',
    completed_at: '2024-02-29T10:08:55Z',
    created_at: '2024-02-29T10:08:00Z',
  },

  // ── case-16 — upload-33, upload-34 ────────────────────────────────────────
  {
    id: 'run-14',
    upload_id: 'upload-33',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[6]),
    error_message: null,
    started_at: '2024-03-03T15:05:00Z',
    completed_at: '2024-03-03T15:05:48Z',
    created_at: '2024-03-03T15:05:00Z',
  },
  {
    id: 'run-15',
    upload_id: 'upload-34',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[6]),
    error_message: null,
    started_at: '2024-03-03T15:07:00Z',
    completed_at: '2024-03-03T15:07:50Z',
    created_at: '2024-03-03T15:07:00Z',
  },

  // ── case-18 — upload-38, upload-39 ────────────────────────────────────────
  {
    id: 'run-16',
    upload_id: 'upload-38',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[8]),
    error_message: null,
    started_at: '2024-03-08T08:05:00Z',
    completed_at: '2024-03-08T08:05:58Z',
    created_at: '2024-03-08T08:05:00Z',
  },
  {
    id: 'run-17',
    upload_id: 'upload-39',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[2]),
    error_message: null,
    started_at: '2024-03-08T08:08:00Z',
    completed_at: '2024-03-08T08:08:44Z',
    created_at: '2024-03-08T08:08:00Z',
  },

  // ── case-20 — upload-43, upload-44 ────────────────────────────────────────
  {
    id: 'run-18',
    upload_id: 'upload-43',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[9]),
    error_message: null,
    started_at: '2024-03-13T09:05:00Z',
    completed_at: '2024-03-13T09:05:55Z',
    created_at: '2024-03-13T09:05:00Z',
  },
  {
    id: 'run-19',
    upload_id: 'upload-44',
    status: 'failed',
    result_json: null,
    error_message: 'Model inference timeout. Please retry.',
    started_at: '2024-03-13T09:08:00Z',
    completed_at: '2024-03-13T09:09:00Z',
    created_at: '2024-03-13T09:08:00Z',
  },

  // ── case-22 — upload-46, upload-47, upload-48 ────────────────────────────
  {
    id: 'run-20',
    upload_id: 'upload-46',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[10]),
    error_message: null,
    started_at: '2024-03-17T10:05:00Z',
    completed_at: '2024-03-17T10:06:02Z',
    created_at: '2024-03-17T10:05:00Z',
  },
  {
    id: 'run-21',
    upload_id: 'upload-47',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[10]),
    error_message: null,
    started_at: '2024-03-17T10:08:00Z',
    completed_at: '2024-03-17T10:08:58Z',
    created_at: '2024-03-17T10:08:00Z',
  },
  {
    id: 'run-22',
    upload_id: 'upload-48',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[2]),
    error_message: null,
    started_at: '2024-03-17T10:10:00Z',
    completed_at: '2024-03-17T10:10:50Z',
    created_at: '2024-03-17T10:10:00Z',
  },

  // ── case-24 — upload-51, upload-52 ────────────────────────────────────────
  {
    id: 'run-23',
    upload_id: 'upload-51',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[11]),
    error_message: null,
    started_at: '2024-03-23T08:35:00Z',
    completed_at: '2024-03-23T08:35:55Z',
    created_at: '2024-03-23T08:35:00Z',
  },
  {
    id: 'run-24',
    upload_id: 'upload-52',
    status: 'completed',
    result_json: makeResult(SPINE_PATHOLOGY_RESULTS[7]),
    error_message: null,
    started_at: '2024-03-23T08:38:00Z',
    completed_at: '2024-03-23T08:38:48Z',
    created_at: '2024-03-23T08:38:00Z',
  },

  // ── In-flight runs for polling demo ───────────────────────────────────────
  {
    id: 'run-25',
    upload_id: 'upload-2',
    status: 'running',
    result_json: null,
    error_message: null,
    started_at: '2024-04-01T08:00:00Z',
    completed_at: null,
    created_at: '2024-04-01T08:00:00Z',
  },
  {
    id: 'run-26',
    upload_id: 'upload-19',
    status: 'running',
    result_json: null,
    error_message: null,
    started_at: '2024-04-01T08:05:00Z',
    completed_at: null,
    created_at: '2024-04-01T08:05:00Z',
  },
  {
    id: 'run-27',
    upload_id: 'upload-20',
    status: 'running',
    result_json: null,
    error_message: null,
    started_at: '2024-04-01T08:06:00Z',
    completed_at: null,
    created_at: '2024-04-01T08:06:00Z',
  },
];
