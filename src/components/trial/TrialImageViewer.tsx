'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowsPointingOutIcon,
  EyeIcon,
  EyeSlashIcon,
  MagnifyingGlassMinusIcon,
  MagnifyingGlassPlusIcon,
} from '@heroicons/react/20/solid';
import { labelColor, labelDisplayFor, uniqueLabels } from '@/components/results/labels';
import { useImageViewer } from '@/components/results/useImageViewer';
import type { Detection, ResultJson, TrialLanguage } from '@/types/api';

// A leaner sibling of components/results/ImageViewer for the trial flow. The
// image is a same-origin object URL (no S3, no signed-URL expiry) so all the
// refresh/next-image plumbing is dropped. The bbox draw + hit-test maths are the
// same fit-to-container model; labels resolve per the doctor's language.

interface TrialImageViewerProps {
  previewUrl: string;
  resultJson: ResultJson | null;
  language: TrialLanguage;
  selectedIndex: number | null;
  onSelectDetection: (index: number | null) => void;
  overlay?: React.ReactNode;
  forceHideBoxes?: boolean;
}

const HOVER_DETECT_PADDING = 4;

interface HoverInfo {
  index: number;
  cx: number;
  cy: number;
}

export function TrialImageViewer({
  previewUrl,
  resultJson,
  language,
  selectedIndex,
  onSelectDetection,
  overlay,
  forceHideBoxes = false,
}: TrialImageViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragStateRef = useRef<{ x: number; y: number } | null>(null);

  const [imageLoaded, setImageLoaded] = useState(false);
  const [hover, setHover] = useState<HoverInfo | null>(null);
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });

  const viewer = useImageViewer();

  // Reset transform + load flag when the image changes.
  useEffect(() => {
    setImageLoaded(false);
    viewer.reset();
    setHover(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewUrl]);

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

    if (!imageLoaded || !img) return;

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

    const detections = Array.isArray(resultJson?.detections) ? resultJson.detections : [];
    const refW = resultJson?.image_width;
    const refH = resultJson?.image_height;
    if (forceHideBoxes || !viewer.showBoxes || detections.length === 0 || !refW || !refH) {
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
  }, [containerSize, imageLoaded, resultJson, selectedIndex, hover, viewer.transform, viewer.showBoxes, forceHideBoxes]);

  useEffect(() => {
    draw();
  }, [draw]);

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
    const refW = resultJson.image_width;
    const refH = resultJson.image_height;
    if (detections.length === 0 || !refW || !refH) return null;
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
    setHover({ index: idx, cx: e.clientX - (rect?.left ?? 0), cy: e.clientY - (rect?.top ?? 0) });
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

  const cursor = (() => {
    if (dragStateRef.current) return 'cursor-grabbing';
    if (viewer.transform.scale > 1) return 'cursor-grab';
    return 'cursor-default';
  })();

  const detections = Array.isArray(resultJson?.detections) ? resultJson.detections : [];

  return (
    <div
      ref={containerRef}
      className="relative h-[600px] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900 lg:h-[720px]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imageRef}
        alt=""
        src={previewUrl}
        className="hidden"
        onLoad={() => setImageLoaded(true)}
      />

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

      {hover && detections[hover.index] && (
        <HoverTooltip detection={detections[hover.index]} language={language} x={hover.cx} y={hover.cy} />
      )}

      <div className="absolute right-3 top-3 flex flex-col items-end gap-2">
        <ToolbarButton onClick={viewer.zoomIn} aria-label="Zoom in" disabled={viewer.transform.scale >= viewer.maxScale}>
          <MagnifyingGlassPlusIcon className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={viewer.zoomOut} aria-label="Zoom out" disabled={viewer.transform.scale <= viewer.minScale}>
          <MagnifyingGlassMinusIcon className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={viewer.reset} aria-label="Fit to screen">
          <ArrowsPointingOutIcon className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => viewer.setShowBoxes(!viewer.showBoxes)}
          aria-label={viewer.showBoxes ? 'Hide boxes' : 'Show boxes'}
        >
          {viewer.showBoxes ? <EyeIcon className="h-4 w-4" /> : <EyeSlashIcon className="h-4 w-4" />}
        </ToolbarButton>
      </div>

      {viewer.showBoxes && !forceHideBoxes && detections.length > 0 && (
        <div className="pointer-events-none absolute bottom-10 left-3 flex flex-col gap-1 rounded bg-black/60 px-2 py-1.5">
          {uniqueLabels(detections.map((d) => d.label)).map((label) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className="h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: labelColor(label) }} />
              <span className="text-[10px] leading-none text-white">
                {labelDisplayFor({ label }, language)}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="pointer-events-none absolute bottom-3 left-3 rounded bg-black/60 px-2 py-1 text-xs text-white">
        {Math.round(viewer.transform.scale * 100)}%
      </div>

      {overlay}
    </div>
  );
}

function HoverTooltip({
  detection,
  language,
  x,
  y,
}: {
  detection: Detection;
  language: TrialLanguage;
  x: number;
  y: number;
}) {
  return (
    <div
      style={{ left: x + 12, top: y + 12 }}
      className="pointer-events-none absolute z-10 max-w-xs rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-card"
    >
      <p className="font-semibold text-slate-900">{labelDisplayFor(detection, language)}</p>
      {detection.vertebra && <p className="mt-0.5 text-slate-500">{detection.vertebra}</p>}
      <p className="mt-1 text-slate-700">{(detection.confidence * 100).toFixed(0)}%</p>
    </div>
  );
}

function ToolbarButton({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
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
