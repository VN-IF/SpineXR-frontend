// Locale is locked to en-GB for DD/MM/YYYY, 24h.
// timeZone is intentionally NOT set — Intl defaults to the runtime's timezone,
// which is the user's OS timezone in the browser. To keep output consistent
// across users, only call these from a Client Component (see
// src/components/ui/formatted-date.tsx) — calling from a Server Component
// would use the server's timezone instead.

const DATE_LOCALE = 'en-GB';

const DATE_OPTS: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
};

const DATETIME_OPTS: Intl.DateTimeFormatOptions = {
  ...DATE_OPTS,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
};

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(DATE_LOCALE, DATE_OPTS).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat(DATE_LOCALE, DATETIME_OPTS).format(new Date(iso));
}
