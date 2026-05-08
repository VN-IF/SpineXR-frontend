'use client';

import { useCallback, useState } from 'react';

export interface ViewerTransform {
  scale: number;
  tx: number;
  ty: number;
}

const MIN_SCALE = 0.1;
const MAX_SCALE = 10;
const ZOOM_STEP = 1.2;

const IDENTITY: ViewerTransform = { scale: 1, tx: 0, ty: 0 };

function clampScale(s: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));
}

export function useImageViewer() {
  const [transform, setTransform] = useState<ViewerTransform>(IDENTITY);
  const [showBoxes, setShowBoxes] = useState(true);

  const reset = useCallback(() => setTransform(IDENTITY), []);

  const zoomIn = useCallback(
    () => setTransform((t) => ({ ...t, scale: clampScale(t.scale * ZOOM_STEP) })),
    [],
  );

  const zoomOut = useCallback(
    () => setTransform((t) => ({ ...t, scale: clampScale(t.scale / ZOOM_STEP) })),
    [],
  );

  /** Wheel-zoom anchored on the cursor position relative to the canvas. */
  const zoomAtPoint = useCallback((delta: number, cx: number, cy: number) => {
    setTransform((prev) => {
      const factor = delta < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
      const nextScale = clampScale(prev.scale * factor);
      if (nextScale === prev.scale) return prev;
      // Keep the point under the cursor stationary in image space:
      //   imgX = (cx - tx) / scale  (must equal before & after)
      const k = nextScale / prev.scale;
      return {
        scale: nextScale,
        tx: cx - k * (cx - prev.tx),
        ty: cy - k * (cy - prev.ty),
      };
    });
  }, []);

  const pan = useCallback(
    (dx: number, dy: number) =>
      setTransform((t) => ({ ...t, tx: t.tx + dx, ty: t.ty + dy })),
    [],
  );

  return {
    transform,
    showBoxes,
    setShowBoxes,
    reset,
    zoomIn,
    zoomOut,
    zoomAtPoint,
    pan,
    minScale: MIN_SCALE,
    maxScale: MAX_SCALE,
  };
}
