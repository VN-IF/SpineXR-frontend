'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowsPointingOutIcon,
  EyeIcon,
  EyeSlashIcon,
  MagnifyingGlassMinusIcon,
  MagnifyingGlassPlusIcon,
  PhotoIcon,
} from '@heroicons/react/20/solid';
import { Spinner } from '@/components/ui/spinner';
import { uploadsApi } from '@/lib/api/index';
import type { Detection, ResultJson } from '@/types/api';
import { labelColor, labelDisplay, uniqueLabels } from './labels';
import { useImageViewer } from './useImageViewer';

interface ImageViewerProps {
  uploadId: string;
  initialPreviewUrl: string | null;
  resultJson: ResultJson | null;
  selectedIndex: number | null;
  onSelectDetection: (index: number | null) => void;
  /** Render an overlay state (e.g. analyzing spinner, error). */
  overlay?: React.ReactNode;
  /** Hide bboxes entirely (e.g. while analyzing). */
  forceHideBoxes?: boolean;
}

const HOVER_DETECT_PADDING = 4; // px of hit-area slack on bbox edges

interface HoverInfo {
  index: number;
  cx: number;
  cy: number;
}

export function ImageViewer({
  uploadId,
  initialPreviewUrl,
  resultJson,
  selectedIndex,
  onSelectDetection,
  overlay,
  forceHideBoxes = false,
}: ImageViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragStateRef = useRef<{ x: number; y: number } | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(initialPreviewUrl);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  // Bounds on the layer-2 refresh fallback so we don't spin forever when the
  // signed URL is genuinely unreachable (e.g. mock S3 host with no bucket).
  const refreshAttemptRef = useRef(0);
  const REFRESH_LIMIT = 1;

  const viewer = useImageViewer();

  useEffect(() => {
    setPreviewUrl(initialPreviewUrl);
    setImageError(false);
    setImageLoaded(false);
    refreshAttemptRef.current = 0;
  }, [initialPreviewUrl, uploadId]);

  // Reset transform when the upload changes.
  useEffect(() => {
    viewer.reset();
    setHover(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uploadId]);

  // Track container size with ResizeObserver so canvas matches layout exactly.
  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const ro = new ResizeObserver(() => {
      setContainerSize({ w: el.clientWidth, h: el.clientHeight });
    });
    ro.observe(el);
    setContainerSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // Layer 2 fallback: if S3 returned 403/404 (URL expired), fetch a fresh one.
  // Capped at REFRESH_LIMIT attempts and treats an unchanged URL as broken so
  // the spinner can never run indefinitely.
  const handleImageError = useCallback(async () => {
    if (refreshing) return;
    if (refreshAttemptRef.current >= REFRESH_LIMIT) {
      setImageError(true);
      return;
    }
    refreshAttemptRef.current += 1;
    setRefreshing(true);
    try {
      const fresh = await uploadsApi.refreshPreviewUrl(uploadId);
      // If the BE handed us back the same URL, the underlying object is
      // genuinely unreachable — refreshing again will not help.
      if (fresh.preview_url === previewUrl) {
        setImageError(true);
        return;
      }
      setPreviewUrl(fresh.preview_url);
      setImageError(false);
    } catch {
      setImageError(true);
    } finally {
      setRefreshing(false);
    }
  }, [uploadId, refreshing, previewUrl]);

  // ── Canvas drawing ──────────────────────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const { w: cw, h: ch } = containerSize;
    if (cw === 0 || ch === 0) return;

    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    if (!imageLoaded || !img || !resultJson) return;

    // Fit-to-container baseline so the image fully shows at scale=1.
    const baseScale = Math.min(cw / img.naturalWidth, ch / img.naturalHeight);
    const fittedW = img.naturalWidth * baseScale;
    const fittedH = img.naturalHeight * baseScale;
    const baseX = (cw - fittedW) / 2;
    const baseY = (ch - fittedH) / 2;

    const { scale, tx, ty } = viewer.transform;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(scale, scale);
    ctx.drawImage(img, baseX, baseY, fittedW, fittedH);

    const detections = Array.isArray(resultJson.detections) ? resultJson.detections : [];
    if (forceHideBoxes || !viewer.showBoxes || detections.length === 0) {
      ctx.restore();
      return;
    }

    // Bbox transform: result_json coordinates are in AI-decode pixels
    // (image_width × image_height). Skip boxes if the AI didn't include
    // those fields — we must not fall back to the preview's intrinsic size
    // because the BE may serve a different resolution than what the AI ran on.
    const refW = resultJson.image_width;
    const refH = resultJson.image_height;
    if (!refW || !refH) {
      ctx.restore();
      return;
    }
    const sx = fittedW / refW;
    const sy = fittedH / refH;

    detections.forEach((det, i) => {
      const x = baseX + det.bbox.x1 * sx;
      const y = baseY + det.bbox.y1 * sy;
      const w = (det.bbox.x2 - det.bbox.x1) * sx;
      const h = (det.bbox.y2 - det.bbox.y1) * sy;
      const isSelected = i === selectedIndex;
      const isHovered = i === hover?.index;
      const color = labelColor(det.label);

      ctx.lineWidth = (isSelected ? 3 : 2) / scale;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.globalAlpha = isSelected || isHovered ? 1 : 0.85;

      ctx.strokeRect(x, y, w, h);

      if (isSelected) {
        ctx.globalAlpha = 0.18;
        ctx.fillRect(x, y, w, h);
        ctx.globalAlpha = 1;
      }
    });

    ctx.restore();
  }, [
    containerSize,
    imageLoaded,
    resultJson,
    selectedIndex,
    hover,
    viewer.transform,
    viewer.showBoxes,
    forceHideBoxes,
  ]);

  useEffect(() => {
    draw();
  }, [draw]);

  // ── Hit testing ─────────────────────────────────────────────────────────────
  function hitTest(clientX: number, clientY: number): number | null {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img || !resultJson) return null;

    const rect = canvas.getBoundingClientRect();
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;

    const baseScale = Math.min(rect.width / img.naturalWidth, rect.height / img.naturalHeight);
    const fittedW = img.naturalWidth * baseScale;
    const fittedH = img.naturalHeight * baseScale;
    const baseX = (rect.width - fittedW) / 2;
    const baseY = (rect.height - fittedH) / 2;

    const { scale, tx, ty } = viewer.transform;

    const detections = Array.isArray(resultJson.detections) ? resultJson.detections : [];
    if (detections.length === 0) return null;

    const refW = resultJson.image_width;
    const refH = resultJson.image_height;
    if (!refW || !refH) return null;
    const sx = fittedW / refW;
    const sy = fittedH / refH;

    for (let i = 0; i < detections.length; i++) {
      const d = detections[i];
      const x = (baseX + d.bbox.x1 * sx) * scale + tx;
      const y = (baseY + d.bbox.y1 * sy) * scale + ty;
      const w = (d.bbox.x2 - d.bbox.x1) * sx * scale;
      const h = (d.bbox.y2 - d.bbox.y1) * sy * scale;

      if (
        cx >= x - HOVER_DETECT_PADDING &&
        cx <= x + w + HOVER_DETECT_PADDING &&
        cy >= y - HOVER_DETECT_PADDING &&
        cy <= y + h + HOVER_DETECT_PADDING
      ) {
        return i;
      }
    }
    return null;
  }

  // ── Mouse handlers ──────────────────────────────────────────────────────────
  function onWheel(e: React.WheelEvent<HTMLCanvasElement>) {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    viewer.zoomAtPoint(e.deltaY, e.clientX - rect.left, e.clientY - rect.top);
  }

  function onMouseDown(e: React.MouseEvent<HTMLCanvasElement>) {
    if (viewer.transform.scale <= 1) return;
    dragStateRef.current = { x: e.clientX, y: e.clientY };
  }

  function onMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    if (dragStateRef.current) {
      const dx = e.clientX - dragStateRef.current.x;
      const dy = e.clientY - dragStateRef.current.y;
      dragStateRef.current = { x: e.clientX, y: e.clientY };
      viewer.pan(dx, dy);
      return;
    }
    if (!resultJson || forceHideBoxes || !viewer.showBoxes) {
      if (hover) setHover(null);
      return;
    }
    const idx = hitTest(e.clientX, e.clientY);
    const rect = canvasRef.current?.getBoundingClientRect();
    if (idx === null) {
      if (hover) setHover(null);
      return;
    }
    setHover({
      index: idx,
      cx: e.clientX - (rect?.left ?? 0),
      cy: e.clientY - (rect?.top ?? 0),
    });
  }

  function onMouseUp() {
    dragStateRef.current = null;
  }

  function onMouseLeave() {
    dragStateRef.current = null;
    setHover(null);
  }

  function onClick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!resultJson || forceHideBoxes || !viewer.showBoxes) return;
    const idx = hitTest(e.clientX, e.clientY);
    onSelectDetection(idx === selectedIndex ? null : idx);
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  const cursor = (() => {
    if (dragStateRef.current) return 'cursor-grabbing';
    if (viewer.transform.scale > 1) return 'cursor-grab';
    return 'cursor-default';
  })();

  const showSkeleton = !!previewUrl && !imageLoaded && !imageError;

  return (
    <div
      ref={containerRef}
      className="relative h-[600px] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900 lg:h-[720px]"
    >
      {/* Hidden <img> used as canvas source. next/image wraps the element which
          would block the direct ref + canvas drawImage path we need here.
          No `crossOrigin` attribute: requiring CORS would cause the load to
          fail when the S3 bucket doesn't allow this origin. drawImage on a
          tainted canvas is fine — we never call getImageData / toDataURL. */}
      {previewUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imageRef}
          alt=""
          src={previewUrl}
          className="hidden"
          onLoad={() => setImageLoaded(true)}
          onError={() => void handleImageError()}
        />
      )}

      <canvas
        ref={canvasRef}
        onWheel={onWheel}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseLeave}
        onClick={onClick}
        className={`absolute inset-0 h-full w-full ${cursor}`}
      />

      {showSkeleton && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Spinner size="lg" />
        </div>
      )}

      {(imageError || (!previewUrl && !overlay)) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400">
          <PhotoIcon className="h-12 w-12" aria-hidden="true" />
          <p className="text-sm">Preview unavailable.</p>
        </div>
      )}

      {/* Hover tooltip */}
      {hover && resultJson?.detections[hover.index] && (
        <HoverTooltip
          detection={resultJson.detections[hover.index]}
          x={hover.cx}
          y={hover.cy}
        />
      )}

      {/* Toolbar */}
      <div className="absolute right-3 top-3 flex flex-col items-end gap-2">
        <ToolbarButton
          onClick={viewer.zoomIn}
          aria-label="Zoom in"
          disabled={viewer.transform.scale >= viewer.maxScale}
        >
          <MagnifyingGlassPlusIcon className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={viewer.zoomOut}
          aria-label="Zoom out"
          disabled={viewer.transform.scale <= viewer.minScale}
        >
          <MagnifyingGlassMinusIcon className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={viewer.reset} aria-label="Fit to screen">
          <ArrowsPointingOutIcon className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => viewer.setShowBoxes(!viewer.showBoxes)}
          aria-label={viewer.showBoxes ? 'Hide boxes' : 'Show boxes'}
        >
          {viewer.showBoxes ? (
            <EyeIcon className="h-4 w-4" />
          ) : (
            <EyeSlashIcon className="h-4 w-4" />
          )}
        </ToolbarButton>
      </div>

      {/* Legend */}
      {viewer.showBoxes && !forceHideBoxes && resultJson && Array.isArray(resultJson.detections) && resultJson.detections.length > 0 && (
        <div className="pointer-events-none absolute bottom-10 left-3 flex flex-col gap-1 rounded bg-black/60 px-2 py-1.5">
          {uniqueLabels(resultJson.detections.map((d) => d.label)).map((label) => (
            <div key={label} className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 shrink-0 rounded-sm"
                style={{ backgroundColor: labelColor(label) }}
              />
              <span className="text-[10px] leading-none text-white">{labelDisplay(label)}</span>
            </div>
          ))}
        </div>
      )}

      {/* Scale readout */}
      <div className="pointer-events-none absolute bottom-3 left-3 rounded bg-black/60 px-2 py-1 text-xs text-white">
        {Math.round(viewer.transform.scale * 100)}%
      </div>

      {overlay}
    </div>
  );
}

function HoverTooltip({
  detection,
  x,
  y,
}: {
  detection: Detection;
  x: number;
  y: number;
}) {
  return (
    <div
      style={{ left: x + 12, top: y + 12 }}
      className="pointer-events-none absolute z-10 max-w-xs rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-card"
    >
      <p className="font-semibold text-slate-900">{labelDisplay(detection.label)}</p>
      <p className="text-slate-500">{detection.label}</p>
      {detection.vertebra && (
        <p className="mt-0.5 text-slate-500">{detection.vertebra}</p>
      )}
      <p className="mt-1 text-slate-700">{(detection.confidence * 100).toFixed(0)}%</p>
    </div>
  );
}

function ToolbarButton({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="flex h-8 w-8 items-center justify-center rounded-md bg-white/90 text-slate-700 shadow-card hover:bg-white disabled:opacity-50"
    >
      {children}
    </button>
  );
}
