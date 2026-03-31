'use client';

import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  XMarkIcon,
} from '@heroicons/react/20/solid';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { type ToastPayload, type ToastType, toast as toastEmitter } from '@/lib/toast';

const MAX_TOASTS = 3;
const AUTO_DISMISS_MS = 4000;

// ── Per-type visual config ────────────────────────────────────────────────────

const CONFIG: Record<
  ToastType,
  { Icon: React.ElementType; containerCls: string; iconCls: string; textCls: string }
> = {
  success: {
    Icon: CheckCircleIcon,
    containerCls: 'bg-status-success-light border-status-success',
    iconCls: 'text-status-success',
    textCls: 'text-status-success-text',
  },
  error: {
    Icon: ExclamationCircleIcon,
    containerCls: 'bg-status-danger-light border-status-danger',
    iconCls: 'text-status-danger',
    textCls: 'text-status-danger-text',
  },
  warning: {
    Icon: ExclamationTriangleIcon,
    containerCls: 'bg-status-warning-light border-status-warning',
    iconCls: 'text-status-warning',
    textCls: 'text-status-warning-text',
  },
  info: {
    Icon: InformationCircleIcon,
    containerCls: 'bg-status-info-light border-status-info',
    iconCls: 'text-status-info',
    textCls: 'text-status-info-text',
  },
};

// ── Individual Toast item ─────────────────────────────────────────────────────

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastPayload;
  onDismiss: (id: string) => void;
}) {
  const { Icon, containerCls, iconCls, textCls } = CONFIG[toast.type];
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    timerRef.current = setTimeout(() => onDismiss(toast.id), AUTO_DISMISS_MS);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [toast.id, onDismiss]);

  return (
    <div
      role="alert"
      aria-live="polite"
      className={cn(
        'flex items-start gap-3 w-80 rounded-lg border px-4 py-3 shadow-card',
        'animate-in slide-in-from-right-4 fade-in duration-200',
        containerCls
      )}
    >
      <Icon className={cn('mt-0.5 size-5 shrink-0', iconCls)} aria-hidden="true" />
      <p className={cn('flex-1 text-sm font-medium leading-snug', textCls)}>{toast.message}</p>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(toast.id)}
        className={cn('shrink-0 rounded p-0.5 opacity-60 transition-opacity hover:opacity-100', textCls)}
      >
        <XMarkIcon className="size-4" />
      </button>
    </div>
  );
}

// ── Toast container (mount once in layout) ────────────────────────────────────

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastPayload[]>([]);

  const dismiss = (id: string) =>
    setToasts((prev) => prev.filter((t) => t.id !== id));

  useEffect(() => {
    return toastEmitter.subscribe((payload) => {
      setToasts((prev) => {
        const next = [...prev, payload];
        // Drop the oldest when over the cap
        return next.length > MAX_TOASTS ? next.slice(next.length - MAX_TOASTS) : next;
      });
    });
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label="Notifications"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 items-end"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
      ))}
    </div>
  );
}
