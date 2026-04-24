'use client';

import { useEffect, useState } from 'react';
import { formatDate, formatDateTime } from '@/lib/date';

// Formats on the client after hydration so the user's OS timezone is used.
// First paint is blank to avoid hydration mismatch with the server render.

export function FormattedDate({ iso }: { iso: string }) {
  const [text, setText] = useState('');
  useEffect(() => setText(formatDate(iso)), [iso]);
  return <span suppressHydrationWarning>{text}</span>;
}

export function FormattedDateTime({ iso }: { iso: string }) {
  const [text, setText] = useState('');
  useEffect(() => setText(formatDateTime(iso)), [iso]);
  return <span suppressHydrationWarning>{text}</span>;
}
