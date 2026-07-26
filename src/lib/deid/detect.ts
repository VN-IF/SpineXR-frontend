// File-type gate for de-identification (FE-P1-01).
//
// The load-bearing rule: only genuine JPEG/PNG images may proceed to
// /v1/trial/infer. DICOM is rejected outright (it carries a rich patient
// metadata header). We verify by MAGIC BYTES, not the filename extension or
// the browser-supplied MIME type — both are trivially spoofable and a
// mislabelled DICOM must never slip through.

import type { FileCheckResult, ImageKind } from './types';

export const MAX_BYTES = 52_428_800; // 50 MB — matches the backend limit.

const JPEG_MAGIC = [0xff, 0xd8, 0xff];
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
// DICOM files carry the ASCII marker "DICM" at byte offset 128 (after a
// 128-byte preamble).
const DICM_OFFSET = 128;
const DICM_MAGIC = [0x44, 0x49, 0x43, 0x4d]; // "DICM"

function matches(bytes: Uint8Array, magic: number[], offset = 0): boolean {
  if (bytes.length < offset + magic.length) return false;
  for (let i = 0; i < magic.length; i++) {
    if (bytes[offset + i] !== magic[i]) return false;
  }
  return true;
}

function looksLikeDicom(bytes: Uint8Array, file: File): boolean {
  if (matches(bytes, DICM_MAGIC, DICM_OFFSET)) return true;
  // Extension/MIME are weak signals but useful for preamble-less DICOM.
  const name = file.name.toLowerCase();
  if (name.endsWith('.dcm') || name.endsWith('.dicom')) return true;
  if (file.type === 'application/dicom') return true;
  return false;
}

function detectKind(bytes: Uint8Array): ImageKind | null {
  if (matches(bytes, JPEG_MAGIC)) return 'jpeg';
  if (matches(bytes, PNG_MAGIC)) return 'png';
  return null;
}

/**
 * Inspect the first bytes of `file` and decide whether it may proceed.
 * Reads only the header slice, not the whole file.
 */
export async function checkFile(file: File): Promise<FileCheckResult> {
  if (file.size > MAX_BYTES) return { ok: false, reason: 'too_large' };

  let bytes: Uint8Array;
  try {
    const header = await file.slice(0, DICM_OFFSET + DICM_MAGIC.length).arrayBuffer();
    bytes = new Uint8Array(header);
  } catch {
    return { ok: false, reason: 'read_error' };
  }

  // Reject DICOM before anything else so it gets a specific message.
  if (looksLikeDicom(bytes, file)) return { ok: false, reason: 'dicom' };

  const kind = detectKind(bytes);
  if (!kind) return { ok: false, reason: 'unsupported' };
  return { ok: true, kind };
}
