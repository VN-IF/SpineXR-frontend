// Client-side de-identification types (FE-P1-01).

/** A redaction rectangle in NATURAL image pixel coordinates. */
export interface MaskRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type ImageKind = 'jpeg' | 'png';

export type FileCheckResult =
  | { ok: true; kind: ImageKind }
  | { ok: false; reason: 'dicom' | 'unsupported' | 'too_large' | 'read_error' };
