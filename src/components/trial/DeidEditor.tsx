'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ExclamationTriangleIcon, TrashIcon } from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { deidentify, type ImageKind, type MaskRect } from '@/lib/deid';
import type { TrialTranslator } from '@/lib/i18n/trial';

// Interactive redaction step (FE-P1-01). The doctor MANUALLY drags boxes over
// any burned-in patient text, then confirms. Confirm bakes the boxes into a
// fresh, metadata-free image (see lib/deid) that is what actually gets uploaded.
// There is no automatic detection — the doctor is responsible for reviewing the
// whole image (the backend's supervisory OCR is the final safety net).

interface DeidEditorProps {
  file: File;
  kind: ImageKind;
  t: TrialTranslator;
  onConfirm: (deidFile: File) => void;
  onCancel: () => void;
}

interface DisplayRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function DeidEditor({ file, kind, t, onConfirm, onCancel }: DeidEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const [masks, setMasks] = useState<MaskRect[]>([]);
  const [dragRect, setDragRect] = useState<DisplayRect | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Object URL lifecycle — created once per file, revoked on unmount.
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const ro = new ResizeObserver(() => setContainerSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setContainerSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // Fit-to-container geometry (no zoom in the editor).
  function geometry() {
    const img = imageRef.current;
    const { w: cw, h: ch } = containerSize;
    if (!img || cw === 0 || ch === 0) return null;
    const baseScale = Math.min(cw / img.naturalWidth, ch / img.naturalHeight);
    const fittedW = img.naturalWidth * baseScale;
    const fittedH = img.naturalHeight * baseScale;
    return {
      baseScale,
      baseX: (cw - fittedW) / 2,
      baseY: (ch - fittedH) / 2,
      natW: img.naturalWidth,
      natH: img.naturalHeight,
    };
  }

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;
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

    if (!imageLoaded) return;
    const geo = geometry();
    if (!geo) return;

    const { baseScale, baseX, baseY } = geo;
    ctx.drawImage(img, baseX, baseY, img.naturalWidth * baseScale, img.naturalHeight * baseScale);

    // Committed masks — red so the doctor sees them; the final bake is solid
    // black. The hovered one lightens + thickens to signal it's click-to-remove.
    masks.forEach((m, i) => {
      const x = baseX + m.x * baseScale;
      const y = baseY + m.y * baseScale;
      const w = m.w * baseScale;
      const h = m.h * baseScale;
      const isHover = i === hovered;
      ctx.fillStyle = isHover ? 'rgba(220, 38, 38, 0.30)' : 'rgba(220, 38, 38, 0.55)';
      ctx.strokeStyle = isHover ? '#ef4444' : '#dc2626';
      ctx.lineWidth = isHover ? 2.5 : 1.5;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
    });

    // In-progress drag rectangle.
    if (dragRect) {
      ctx.fillStyle = 'rgba(220, 38, 38, 0.30)';
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.5;
      ctx.fillRect(dragRect.x, dragRect.y, dragRect.w, dragRect.h);
      ctx.strokeRect(dragRect.x, dragRect.y, dragRect.w, dragRect.h);
    }
    // `geometry` is a stable local reader over imageRef + containerSize (already deps).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerSize, imageLoaded, masks, dragRect, hovered]);

  useEffect(() => {
    draw();
  }, [draw]);

  function toNatural(dx: number, dy: number, geo: NonNullable<ReturnType<typeof geometry>>) {
    return {
      x: Math.min(Math.max(0, (dx - geo.baseX) / geo.baseScale), geo.natW),
      y: Math.min(Math.max(0, (dy - geo.baseY) / geo.baseScale), geo.natH),
    };
  }

  function localPoint(e: React.MouseEvent) {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  // Topmost mask under a display-space point, or null.
  function maskAtPoint(dx: number, dy: number): number | null {
    const geo = geometry();
    if (!geo) return null;
    for (let i = masks.length - 1; i >= 0; i--) {
      const m = masks[i];
      const x = geo.baseX + m.x * geo.baseScale;
      const y = geo.baseY + m.y * geo.baseScale;
      const w = m.w * geo.baseScale;
      const h = m.h * geo.baseScale;
      if (dx >= x && dx <= x + w && dy >= y && dy <= y + h) return i;
    }
    return null;
  }

  function onMouseDown(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!imageLoaded) return;
    dragStartRef.current = localPoint(e);
    setDragRect(null);
  }

  function onMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    const p = localPoint(e);
    if (dragStartRef.current) {
      const s = dragStartRef.current;
      setDragRect({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) });
      return;
    }
    // Not dragging → track which box is hovered (for click-to-remove affordance).
    setHovered(maskAtPoint(p.x, p.y));
  }

  function onMouseUp() {
    const start = dragStartRef.current;
    const dr = dragRect;
    dragStartRef.current = null;
    setDragRect(null);

    // A real drag creates a mask.
    if (dr && dr.w >= 4 && dr.h >= 4) {
      const geo = geometry();
      if (!geo) return;
      const tl = toNatural(dr.x, dr.y, geo);
      const br = toNatural(dr.x + dr.w, dr.y + dr.h, geo);
      setMasks((prev) => [...prev, { x: tl.x, y: tl.y, w: br.x - tl.x, h: br.y - tl.y }]);
      setNotice(null);
      return;
    }

    // A click (no meaningful drag) on a box removes it.
    if (start) {
      const idx = maskAtPoint(start.x, start.y);
      if (idx !== null) {
        setMasks((prev) => prev.filter((_, i) => i !== idx));
        setHovered(null);
      }
    }
  }

  function onMouseLeave() {
    dragStartRef.current = null;
    setDragRect(null);
    setHovered(null);
  }

  async function confirm() {
    setConfirming(true);
    try {
      const deidFile = await deidentify(file, masks, kind);
      onConfirm(deidFile);
    } catch {
      setNotice(t('errRead'));
      setConfirming(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold text-slate-900">{t('deidTitle')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('deidInstructions')}</p>
      </div>

      {/* Warning — the doctor is solely responsible for masking; nothing is automatic. */}
      <div className="flex items-start gap-2 rounded-md border border-status-warning bg-status-warning-light px-3 py-2 text-xs text-status-warning-text">
        <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{t('deidWarning')}</span>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setMasks([])}
          disabled={masks.length === 0}
          leftIcon={<TrashIcon className="h-4 w-4" />}
        >
          {t('deidClear')}
        </Button>
        <span className="text-xs text-slate-500">
          {masks.length} {t('deidBoxes')}
          {masks.length > 0 && <span className="ml-2 text-slate-400">· {t('deidClickToRemove')}</span>}
        </span>
      </div>

      {notice && (
        <p className="rounded-md border border-status-danger bg-status-danger-light px-3 py-2 text-xs text-status-danger-text">
          {notice}
        </p>
      )}

      {/* Canvas */}
      <div
        ref={containerRef}
        className="relative h-[520px] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900"
      >
        {objectUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={imageRef}
            alt=""
            src={objectUrl}
            className="hidden"
            onLoad={() => setImageLoaded(true)}
          />
        )}
        <canvas
          ref={canvasRef}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseLeave}
          className={`absolute inset-0 h-full w-full ${hovered !== null ? 'cursor-pointer' : 'cursor-crosshair'}`}
        />
        {!imageLoaded && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Spinner size="lg" />
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={confirming}>
          {t('deidCancel')}
        </Button>
        <Button onClick={() => void confirm()} loading={confirming}>
          {masks.length === 0 ? t('deidSkip') : t('deidConfirm')}
        </Button>
      </div>
    </div>
  );
}
