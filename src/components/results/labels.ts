// FE-06 — VinDr-SpineXR 7-class metadata.
//
// Keys MUST match the AI output verbatim (the dataset spells
// "Spondylolysthesis" without the second 'i'). The `display` field is the
// en-GB string we render to the user — that's where the medically-correct
// spelling lives.

export interface LabelMeta {
  display: string;
  color: string;
}

export const LABEL_MAP: Record<string, LabelMeta> = {
  'Osteophytes':           { display: 'Osteophytes',          color: '#0ea5e9' }, // sky-500
  'Disc space narrowing':  { display: 'Disc space narrowing', color: '#f97316' }, // orange-500
  'Foraminal stenosis':    { display: 'Foraminal stenosis',   color: '#a855f7' }, // purple-500
  'Other lesions':         { display: 'Other lesions',        color: '#64748b' }, // slate-500
  'Spondylolysthesis':     { display: 'Spondylolisthesis',    color: '#22c55e' }, // green-500
  'Surgical implant':      { display: 'Surgical implant',     color: '#eab308' }, // yellow-500
  'Vertebral collapse':    { display: 'Vertebral collapse',   color: '#ef4444' }, // red-500
};

const FALLBACK_COLOR = '#475569'; // slate-600

export function labelDisplay(labelEn: string): string {
  return LABEL_MAP[labelEn]?.display ?? labelEn;
}

/**
 * Language-aware display label for the trial flow. The AI ships all three
 * languages on each detection (`label` / `label_vn` / `label_fr`); we pick by
 * the doctor's selected language and fall back to the English `label` when a
 * localised string is missing. Colours still key off `label` (see labelColor).
 */
export function labelDisplayFor(
  detection: { label: string; label_vn?: string | null; label_fr?: string | null },
  language: 'vi' | 'en' | 'fr',
): string {
  if (language === 'vi') return detection.label_vn?.trim() || labelDisplay(detection.label);
  if (language === 'fr') return detection.label_fr?.trim() || labelDisplay(detection.label);
  return labelDisplay(detection.label);
}

export function labelColor(labelEn: string): string {
  return LABEL_MAP[labelEn]?.color ?? FALLBACK_COLOR;
}

export function uniqueLabels(labels: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const l of labels) {
    if (seen.has(l)) continue;
    seen.add(l);
    result.push(l);
  }
  return result;
}

export function confidenceTone(confidence: number): 'high' | 'mid' | 'low' {
  if (confidence >= 0.8) return 'high';
  if (confidence >= 0.6) return 'mid';
  return 'low';
}
