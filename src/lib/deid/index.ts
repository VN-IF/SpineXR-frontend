// Public entry point for client-side de-identification (FE-P1-01).
//
// Everything the trial flow needs from de-id goes through here. The whole
// module sits behind the NEXT_PUBLIC_DEIDENTIFY flag: in Phase 2 set it to
// "off" and `isDeidEnabled()` returns false, so the workspace skips the
// redaction step entirely — WITHOUT deleting any of this code.

import { checkFile, MAX_BYTES } from './detect';
import { reencodeWithMasks } from './reencode';
import type { FileCheckResult, ImageKind, MaskRect } from './types';

/** Flag-gated. Default ON (Phase 1); only an explicit "off" disables it. */
export function isDeidEnabled(): boolean {
  return process.env.NEXT_PUBLIC_DEIDENTIFY !== 'off';
}

/**
 * Produce a clean, metadata-free File ready for /v1/trial/infer:
 *   • pixels re-encoded (EXIF and all other metadata dropped)
 *   • redaction rects baked in as solid black
 *   • filename replaced with a neutral one (the original could itself be PII,
 *     e.g. "Nguyen_Van_A.jpg")
 */
export async function deidentify(
  file: File,
  masks: MaskRect[],
  kind: ImageKind,
): Promise<File> {
  const blob = await reencodeWithMasks(file, masks, kind);
  const ext = kind === 'png' ? 'png' : 'jpg';
  return new File([blob], `trial.${ext}`, { type: blob.type });
}

export { checkFile, MAX_BYTES };
export type { FileCheckResult, ImageKind, MaskRect };
