'use client';

import { useEffect, useRef } from 'react';
import { confidenceTone, labelColor, labelDisplayFor } from '@/components/results/labels';
import type { TrialTranslator } from '@/lib/i18n/trial';
import type { Detection, TrialLanguage } from '@/types/api';

interface DetectionsPanelProps {
  detections: Detection[];
  language: TrialLanguage;
  selectedIndex: number | null;
  onSelect: (index: number | null) => void;
  t: TrialTranslator;
}

export function DetectionsPanel({
  detections,
  language,
  selectedIndex,
  onSelect,
  t,
}: DetectionsPanelProps) {
  const allLowConfidence =
    detections.length > 0 && detections.every((d) => d.confidence < 0.5);

  if (detections.length === 0) {
    return <p className="py-8 text-center text-sm text-slate-500">{t('noFindings')}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {allLowConfidence && (
        <div className="rounded-md border border-status-warning bg-status-warning-light px-3 py-2 text-xs text-status-warning-text">
          ⚠ {t('lowConfidenceWarning')}
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {detections.map((d, i) => (
          <DetectionItem
            key={i}
            detection={d}
            language={language}
            selected={i === selectedIndex}
            onClick={() => onSelect(i === selectedIndex ? null : i)}
          />
        ))}
      </ul>
    </div>
  );
}

function DetectionItem({
  detection,
  language,
  selected,
  onClick,
}: {
  detection: Detection;
  language: TrialLanguage;
  selected: boolean;
  onClick: () => void;
}) {
  const ref = useRef<HTMLLIElement | null>(null);
  const color = labelColor(detection.label);
  const tone = confidenceTone(detection.confidence);
  const widthPct = Math.round(detection.confidence * 100);

  useEffect(() => {
    if (selected && ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selected]);

  const toneBar: Record<typeof tone, string> = {
    high: 'bg-status-success',
    mid: 'bg-status-warning',
    low: 'bg-status-danger',
  };

  return (
    <li
      ref={ref}
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className={`flex cursor-pointer flex-col gap-1 rounded-md border px-3 py-2 transition-colors ${
        selected ? 'border-primary-500 bg-primary-50' : 'border-slate-200 bg-white hover:bg-slate-50'
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
        <span className="flex-1 text-sm font-semibold text-slate-900">
          {labelDisplayFor(detection, language)}
        </span>
        {detection.vertebra && (
          <span className="rounded-sm bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-600">
            {detection.vertebra}
          </span>
        )}
        <span className="text-xs font-medium text-slate-700">{widthPct}%</span>
      </div>
      <div className="ml-4 mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full ${toneBar[tone]} transition-all duration-500 ease-out`}
          style={{ width: `${widthPct}%` }}
        />
      </div>
    </li>
  );
}
