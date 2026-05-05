'use client';

import { CheckIcon } from '@heroicons/react/20/solid';
import { cn } from '@/lib/utils';

interface StepperProps {
  current: 1 | 2;
  steps: readonly [string, string];
}

export function Stepper({ current, steps }: StepperProps) {
  return (
    <ol className="flex items-center gap-3">
      {steps.map((label, idx) => {
        const stepNum = (idx + 1) as 1 | 2;
        const done = stepNum < current;
        const active = stepNum === current;
        return (
          <li key={label} className="flex items-center gap-3">
            <span
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold',
                done && 'bg-status-success text-white',
                active && 'bg-primary-600 text-white',
                !done && !active && 'bg-slate-200 text-slate-500',
              )}
            >
              {done ? <CheckIcon className="h-4 w-4" aria-hidden="true" /> : stepNum}
            </span>
            <span
              className={cn(
                'text-sm font-medium',
                active ? 'text-slate-900' : 'text-slate-500',
              )}
            >
              {label}
            </span>
            {stepNum < steps.length && (
              <span className="ml-1 h-px w-12 bg-slate-200" aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
