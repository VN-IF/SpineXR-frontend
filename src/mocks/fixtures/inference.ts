import type { InferenceRunOut } from '@/types/api';

export interface BoundingBox {
  label: string;
  confidence: number;
  bbox: [number, number, number, number]; // [x, y, w, h]
}

export const SPINE_PATHOLOGY_RESULTS: BoundingBox[][] = [
  // [0] L4-L5 disc herniation
  [
    { label: 'disc_herniation', confidence: 0.92, bbox: [112, 245, 68, 42] },
    { label: 'disc_herniation', confidence: 0.84, bbox: [115, 298, 65, 40] },
    { label: 'vertebral_fracture', confidence: 0.61, bbox: [108, 188, 72, 38] },
  ],
  // [1] spondylolisthesis + disc
  [
    { label: 'spondylolisthesis', confidence: 0.89, bbox: [130, 310, 80, 50] },
    { label: 'disc_herniation', confidence: 0.76, bbox: [128, 360, 75, 44] },
  ],
  // [2] vertebral fracture T6
  [
    { label: 'vertebral_fracture', confidence: 0.94, bbox: [105, 220, 70, 45] },
  ],
  // [3] multi-level disc + spondylolisthesis
  [
    { label: 'disc_herniation', confidence: 0.88, bbox: [118, 270, 66, 41] },
    { label: 'spondylolisthesis', confidence: 0.72, bbox: [122, 330, 78, 48] },
    { label: 'disc_herniation', confidence: 0.65, bbox: [116, 315, 64, 39] },
  ],
  // [4] post-laminectomy hardware
  [
    { label: 'hardware_present', confidence: 0.97, bbox: [110, 280, 74, 55] },
    { label: 'disc_herniation', confidence: 0.58, bbox: [114, 340, 68, 40] },
  ],
  // [5] ankylosing spondylitis bamboo spine
  [
    { label: 'ankylosis', confidence: 0.91, bbox: [100, 150, 90, 300] },
    { label: 'sacroiliac_fusion', confidence: 0.87, bbox: [95, 460, 100, 60] },
  ],
  // [6] lumbar disc protrusion L5-S1
  [
    { label: 'disc_herniation', confidence: 0.96, bbox: [120, 380, 70, 45] },
    { label: 'spinal_stenosis', confidence: 0.79, bbox: [118, 375, 72, 50] },
  ],
  // [7] retrolisthesis L4
  [
    { label: 'retrolisthesis', confidence: 0.83, bbox: [125, 295, 75, 42] },
    { label: 'disc_herniation', confidence: 0.67, bbox: [122, 340, 70, 38] },
  ],
  // [8] thoracic osteoporotic fractures
  [
    { label: 'vertebral_fracture', confidence: 0.90, bbox: [108, 195, 68, 40] },
    { label: 'vertebral_fracture', confidence: 0.85, bbox: [110, 240, 66, 38] },
    { label: 'osteopenia', confidence: 0.73, bbox: [95, 140, 95, 350] },
  ],
  // [9] degenerative scoliosis
  [
    { label: 'scoliosis', confidence: 0.93, bbox: [80, 160, 120, 320] },
    { label: 'lateral_listhesis', confidence: 0.78, bbox: [115, 290, 72, 44] },
  ],
  // [10] metastatic lesion T8
  [
    { label: 'lytic_lesion', confidence: 0.88, bbox: [106, 230, 72, 46] },
    { label: 'vertebral_fracture', confidence: 0.71, bbox: [108, 225, 70, 50] },
  ],
  // [11] failed back surgery re-herniation
  [
    { label: 'disc_herniation', confidence: 0.90, bbox: [119, 360, 68, 44] },
    { label: 'hardware_present', confidence: 0.95, bbox: [112, 290, 75, 58] },
    { label: 'scar_tissue', confidence: 0.62, bbox: [116, 350, 65, 40] },
  ],
];

export const mockInferenceRuns: InferenceRunOut[] = [
  // ── Original runs ─────────────────────────────────────────────────────────
  {
    id: 'run-1',
    upload_id: 'upload-1',
    status: 'accepted',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[0] },
    error_message: null,
    started_at: '2024-02-01T09:10:00Z',
    completed_at: '2024-02-01T09:10:45Z',
    created_at: '2024-02-01T09:10:00Z',
  },
  {
    id: 'run-2',
    upload_id: 'upload-3',
    status: 'accepted',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[1] },
    error_message: null,
    started_at: '2024-02-03T10:40:00Z',
    completed_at: '2024-02-03T10:41:10Z',
    created_at: '2024-02-03T10:40:00Z',
  },

  // ── Extended runs ─────────────────────────────────────────────────────────

  // case-3 (completed) — upload-6
  {
    id: 'run-3',
    upload_id: 'upload-6',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[2] },
    error_message: null,
    started_at: '2024-02-06T08:05:00Z',
    completed_at: '2024-02-06T08:05:52Z',
    created_at: '2024-02-06T08:05:00Z',
  },
  // case-5 (completed) — upload-10, upload-11
  {
    id: 'run-4',
    upload_id: 'upload-10',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[3] },
    error_message: null,
    started_at: '2024-02-10T10:00:00Z',
    completed_at: '2024-02-10T10:01:05Z',
    created_at: '2024-02-10T10:00:00Z',
  },
  {
    id: 'run-5',
    upload_id: 'upload-11',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[1] },
    error_message: null,
    started_at: '2024-02-10T10:03:00Z',
    completed_at: '2024-02-10T10:03:48Z',
    created_at: '2024-02-10T10:03:00Z',
  },
  // case-7 (completed) — upload-15, upload-16
  {
    id: 'run-6',
    upload_id: 'upload-15',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[9] },
    error_message: null,
    started_at: '2024-02-14T09:00:00Z',
    completed_at: '2024-02-14T09:01:10Z',
    created_at: '2024-02-14T09:00:00Z',
  },
  {
    id: 'run-7',
    upload_id: 'upload-16',
    status: 'rejected',
    result_json: { detections: [] },
    error_message: null,
    started_at: '2024-02-14T09:03:00Z',
    completed_at: '2024-02-14T09:03:55Z',
    created_at: '2024-02-14T09:03:00Z',
  },
  // case-10 (completed) — upload-21, upload-22
  {
    id: 'run-8',
    upload_id: 'upload-21',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[2] },
    error_message: null,
    started_at: '2024-02-21T09:05:00Z',
    completed_at: '2024-02-21T09:05:58Z',
    created_at: '2024-02-21T09:05:00Z',
  },
  {
    id: 'run-9',
    upload_id: 'upload-22',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[8] },
    error_message: null,
    started_at: '2024-02-21T09:07:00Z',
    completed_at: '2024-02-21T09:07:44Z',
    created_at: '2024-02-21T09:07:00Z',
  },
  // case-12 (completed) — upload-25 (failed), upload-26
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
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[4] },
    error_message: null,
    started_at: '2024-02-25T08:40:00Z',
    completed_at: '2024-02-25T08:40:52Z',
    created_at: '2024-02-25T08:40:00Z',
  },
  // case-14 (completed) — upload-30, upload-31
  {
    id: 'run-12',
    upload_id: 'upload-30',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[5] },
    error_message: null,
    started_at: '2024-02-29T10:05:00Z',
    completed_at: '2024-02-29T10:06:00Z',
    created_at: '2024-02-29T10:05:00Z',
  },
  {
    id: 'run-13',
    upload_id: 'upload-31',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[5] },
    error_message: null,
    started_at: '2024-02-29T10:08:00Z',
    completed_at: '2024-02-29T10:08:55Z',
    created_at: '2024-02-29T10:08:00Z',
  },
  // case-16 (completed) — upload-33, upload-34
  {
    id: 'run-14',
    upload_id: 'upload-33',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[6] },
    error_message: null,
    started_at: '2024-03-03T15:05:00Z',
    completed_at: '2024-03-03T15:05:48Z',
    created_at: '2024-03-03T15:05:00Z',
  },
  {
    id: 'run-15',
    upload_id: 'upload-34',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[6] },
    error_message: null,
    started_at: '2024-03-03T15:07:00Z',
    completed_at: '2024-03-03T15:07:50Z',
    created_at: '2024-03-03T15:07:00Z',
  },
  // case-18 (completed) — upload-38, upload-39
  {
    id: 'run-16',
    upload_id: 'upload-38',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[8] },
    error_message: null,
    started_at: '2024-03-08T08:05:00Z',
    completed_at: '2024-03-08T08:05:58Z',
    created_at: '2024-03-08T08:05:00Z',
  },
  {
    id: 'run-17',
    upload_id: 'upload-39',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[2] },
    error_message: null,
    started_at: '2024-03-08T08:08:00Z',
    completed_at: '2024-03-08T08:08:44Z',
    created_at: '2024-03-08T08:08:00Z',
  },
  // case-20 (completed) — upload-43, upload-44
  {
    id: 'run-18',
    upload_id: 'upload-43',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[9] },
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
  // case-22 (completed) — upload-46, upload-47, upload-48
  {
    id: 'run-20',
    upload_id: 'upload-46',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[10] },
    error_message: null,
    started_at: '2024-03-17T10:05:00Z',
    completed_at: '2024-03-17T10:06:02Z',
    created_at: '2024-03-17T10:05:00Z',
  },
  {
    id: 'run-21',
    upload_id: 'upload-47',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[10] },
    error_message: null,
    started_at: '2024-03-17T10:08:00Z',
    completed_at: '2024-03-17T10:08:58Z',
    created_at: '2024-03-17T10:08:00Z',
  },
  {
    id: 'run-22',
    upload_id: 'upload-48',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[2] },
    error_message: null,
    started_at: '2024-03-17T10:10:00Z',
    completed_at: '2024-03-17T10:10:50Z',
    created_at: '2024-03-17T10:10:00Z',
  },
  // case-24 (completed) — upload-51, upload-52
  {
    id: 'run-23',
    upload_id: 'upload-51',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[11] },
    error_message: null,
    started_at: '2024-03-23T08:35:00Z',
    completed_at: '2024-03-23T08:35:55Z',
    created_at: '2024-03-23T08:35:00Z',
  },
  {
    id: 'run-24',
    upload_id: 'upload-52',
    status: 'completed',
    result_json: { detections: SPINE_PATHOLOGY_RESULTS[7] },
    error_message: null,
    started_at: '2024-03-23T08:38:00Z',
    completed_at: '2024-03-23T08:38:48Z',
    created_at: '2024-03-23T08:38:00Z',
  },

  // ── In-flight runs for polling demo ───────────────────────────────────────
  // case-1 (open) — upload-2 still being analyzed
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
  // case-9 (open) — both uploads still being analyzed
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
