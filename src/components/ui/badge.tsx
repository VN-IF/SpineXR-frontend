import { cn } from '@/lib/utils';

type BadgeVariant = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

const variantMap: Record<BadgeVariant, string> = {
  success: 'bg-status-success-light text-status-success-text',
  warning: 'bg-status-warning-light text-status-warning-text',
  danger:  'bg-status-danger-light text-status-danger-text',
  info:    'bg-status-info-light text-status-info-text',
  neutral: 'bg-status-neutral-light text-status-neutral-text',
};

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ variant = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        variantMap[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
