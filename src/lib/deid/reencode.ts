// Canvas re-encode (FE-P1-01).
//
// Re-drawing the decoded pixels onto a fresh canvas and re-exporting drops ALL
// embedded metadata (EXIF, XMP, comments) — the new blob contains only pixels.
// The same pass bakes redaction rectangles in as solid black, so masked regions
// are destroyed at the pixel level (not merely covered by an overlay).

import type { ImageKind, MaskRect } from './types';

const JPEG_QUALITY = 0.95;

/**
 * Decode `file`, paint it onto a canvas, black out every mask rect, and
 * re-encode. The result carries no metadata. Mask coordinates are in natural
 * image pixels.
 */
export async function reencodeWithMasks(
  file: File,
  masks: MaskRect[],
  kind: ImageKind,
): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.drawImage(bitmap, 0, 0);

    if (masks.length > 0) {
      ctx.fillStyle = '#000000';
      for (const m of masks) {
        ctx.fillRect(m.x, m.y, m.w, m.h);
      }
    }

    const mime = kind === 'png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, mime, kind === 'png' ? undefined : JPEG_QUALITY),
    );
    if (!blob) throw new Error('Canvas re-encode produced no output');
    return blob;
  } finally {
    bitmap.close();
  }
}
