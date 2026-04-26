import { cn } from '@/lib/utils';

type LogoSize = 'sm' | 'md';

const sizeMap: Record<LogoSize, { box: string; icon: string; text: string }> = {
  sm: { box: 'h-8 w-8', icon: 'h-5 w-5', text: 'text-lg' },
  md: { box: 'h-10 w-10', icon: 'h-6 w-6', text: 'text-xl' },
};

interface LogoProps {
  size?: LogoSize;
  className?: string;
}

export function Logo({ size = 'md', className }: LogoProps) {
  const s = sizeMap[size];
  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      <div
        className={cn(
          'flex items-center justify-center rounded-lg bg-primary-600',
          s.box,
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={cn(s.icon, 'text-white')}
          aria-hidden="true"
        >
          <path
            d="M12 2L4 6v12l8 4 8-4V6l-8-4z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M12 8v8M8 10l4-2 4 2"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <span className={cn('font-bold tracking-tight text-slate-900', s.text)}>
        Spine<span className="text-primary-600">XR</span>
      </span>
    </div>
  );
}
