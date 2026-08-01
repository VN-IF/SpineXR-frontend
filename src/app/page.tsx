import { redirect } from 'next/navigation';

// In practice the proxy (src/proxy.ts) handles '/' at the edge and sends
// signed-in doctors to /dashboard. This is the fallback for when the proxy
// doesn't run: default to the public trial, which needs no account.
export default function Home() {
  redirect('/trial');
}
