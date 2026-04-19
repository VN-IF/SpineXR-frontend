'use client';

import { useEffect, useState } from 'react';

const isMockingEnabled =
  process.env.NODE_ENV === 'development' &&
  process.env.NEXT_PUBLIC_ENABLE_MSW !== 'false';

async function enableMocking(): Promise<void> {
  if (!isMockingEnabled) return;
  const { worker } = await import('@/mocks/browser');
  await worker.start({ onUnhandledRequest: 'bypass' });
}

let mswReady: Promise<void> | null = null;

function getMswReady(): Promise<void> {
  if (!mswReady) mswReady = enableMocking();
  return mswReady;
}

export function MSWProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(!isMockingEnabled);

  useEffect(() => {
    if (!isMockingEnabled) return;
    getMswReady().then(() => setReady(true));
  }, []);

  if (!ready) return null;
  return <>{children}</>;
}
