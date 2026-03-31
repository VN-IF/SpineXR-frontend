import { cn } from '@/lib/utils';

type SpinnerSize = 'sm' | 'md' | 'lg';

const sizeMap: Record<SpinnerSize, string> = {
  sm: 'h-3 w-3 border-2',
  md: 'h-5 w-5 border-2',
  lg: 'h-8 w-8 border-[3px]',
};

interface SpinnerProps {
  size?: SpinnerSize;
  className?: string;
  'aria-label'?: string;
}

export function Spinner({ size = 'md', className, 'aria-label': ariaLabel }: SpinnerProps) {
  return (
    <div
      role="status"
      aria-label={ariaLabel ?? 'Loading'}
      className={cn(
        'animate-spin rounded-full border-slate-200 border-t-primary-600',
        sizeMap[size],
        className
      )}
    >
      <span className="sr-only">{ariaLabel ?? 'Loading…'}</span>
    </div>
  );
}
