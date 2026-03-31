'use client';

import { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftAddon?: React.ReactNode;
  rightAddon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, helperText, leftAddon, rightAddon, className, id: idProp, ...props },
  ref
) {
  const generatedId = useId();
  const id = idProp ?? generatedId;
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;

  const describedBy =
    [error ? errorId : null, helperText && !error ? helperId : null]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-slate-700">
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        {leftAddon && (
          <div className="pointer-events-none absolute left-3 flex items-center text-slate-400">
            {leftAddon}
          </div>
        )}

        <input
          ref={ref}
          id={id}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          className={cn(
            'w-full rounded border bg-white px-3 py-2 text-sm text-slate-900',
            'placeholder:text-slate-400',
            'focus:outline-none focus:ring-2 focus:ring-primary-600 focus:border-primary-600',
            'transition-colors',
            error
              ? 'border-status-danger ring-1 ring-status-danger'
              : 'border-slate-300 hover:border-slate-400',
            leftAddon && 'pl-9',
            rightAddon && 'pr-9',
            className
          )}
          {...props}
        />

        {rightAddon && (
          <div className="pointer-events-none absolute right-3 flex items-center text-slate-400">
            {rightAddon}
          </div>
        )}
      </div>

      {error && (
        <p id={errorId} className="text-xs text-status-danger">
          {error}
        </p>
      )}

      {helperText && !error && (
        <p id={helperId} className="text-xs text-slate-500">
          {helperText}
        </p>
      )}
    </div>
  );
});
