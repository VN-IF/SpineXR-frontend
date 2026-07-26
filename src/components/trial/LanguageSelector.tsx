'use client';

import { LanguageIcon } from '@heroicons/react/20/solid';
import { TRIAL_LANGUAGE_LABELS, TRIAL_LANGUAGES } from '@/lib/i18n/trial';
import type { TrialLanguage } from '@/types/api';

// Language selector — drives BOTH the agent reply language (`language` field
// sent to /chat + /report) and which detection label + static UI string is
// shown. Native <select> for accessibility and zero extra deps.

interface LanguageSelectorProps {
  value: TrialLanguage;
  onChange: (language: TrialLanguage) => void;
  label: string;
}

export function LanguageSelector({ value, onChange, label }: LanguageSelectorProps) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-slate-600">
      <LanguageIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as TrialLanguage)}
        className="rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 hover:border-slate-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600"
        aria-label={label}
      >
        {TRIAL_LANGUAGES.map((lang) => (
          <option key={lang} value={lang}>
            {TRIAL_LANGUAGE_LABELS[lang]}
          </option>
        ))}
      </select>
    </label>
  );
}
