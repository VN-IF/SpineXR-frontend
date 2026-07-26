'use client';

import { useSyncExternalStore } from 'react';
import { formatDate, formatDateTime } from '@/lib/date';

// Formats on the client after hydration so the user's OS timezone is used.
// First paint is blank to avoid hydration mismatch with the server render.
//
// useSyncExternalStore returns the server snapshot (false) during SSR and the
// first hydration render, then re-renders with the client snapshot (true) —
// giving the post-hydration switch without a setState-in-effect.

const subscribe = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

export function FormattedDate({ iso }: { iso: string }) {
  const hydrated = useHydrated();
  return <span suppressHydrationWarning>{hydrated ? formatDate(iso) : ''}</span>;
}

export function FormattedDateTime({ iso }: { iso: string }) {
  const hydrated = useHydrated();
  return <span suppressHydrationWarning>{hydrated ? formatDateTime(iso) : ''}</span>;
}
