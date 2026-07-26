import { ExclamationTriangleIcon } from '@heroicons/react/20/solid';

// Mandatory disclaimer (spec §1.3). ALWAYS visible on chat + report, cannot be
// dismissed. Text is passed in already localised to the trial language.

export function Disclaimer({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 border-t border-slate-100 bg-slate-50 px-4 py-3 text-[11px] leading-snug text-slate-500">
      <ExclamationTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-warning" aria-hidden="true" />
      <p>{text}</p>
    </div>
  );
}
