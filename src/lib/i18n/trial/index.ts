import type { TrialLanguage } from '@/types/api';
import { en, type TrialMessageKey } from './en';
import { fr } from './fr';
import { vi } from './vi';

const DICTIONARIES: Record<TrialLanguage, Record<TrialMessageKey, string>> = {
  en,
  vi,
  fr,
};

export const TRIAL_LANGUAGES: readonly TrialLanguage[] = ['vi', 'en', 'fr'];

export const TRIAL_LANGUAGE_LABELS: Record<TrialLanguage, string> = {
  vi: 'Tiếng Việt',
  en: 'English',
  fr: 'Français',
};

export type TrialTranslator = (key: TrialMessageKey) => string;

/**
 * Build a translator for `lang`. Falls back to English (then the raw key) for
 * any missing entry so a typo never renders blank. Pure — safe to memoise on
 * the current trial language.
 */
export function createTranslator(lang: TrialLanguage): TrialTranslator {
  const dict = DICTIONARIES[lang] ?? DICTIONARIES.vi;
  return (key) => dict[key] ?? en[key] ?? key;
}

export type { TrialMessageKey };
