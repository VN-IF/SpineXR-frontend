import { cn } from '@/lib/utils';

// ── Card ──────────────────────────────────────────────────────────────────────

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-slate-200 bg-white shadow-card',
        className
      )}
    >
      {children}
    </div>
  );
}

// ── CardHeader ────────────────────────────────────────────────────────────────

interface CardHeaderProps {
  title?: string;
  description?: string;
  /** Optional element rendered in the top-right corner (e.g. a Button). */
  action?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export function CardHeader({ title, description, action, className, children }: CardHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between border-b border-slate-200 px-6 py-4', className)}>
      <div className="flex flex-col gap-0.5">
        {title && <h3 className="text-base font-semibold text-slate-900">{title}</h3>}
        {description && <p className="text-sm text-slate-500">{description}</p>}
        {children}
      </div>
      {action && <div className="ml-4 shrink-0">{action}</div>}
    </div>
  );
}

// ── CardBody ──────────────────────────────────────────────────────────────────

interface CardBodyProps {
  children: React.ReactNode;
  className?: string;
}

export function CardBody({ children, className }: CardBodyProps) {
  return <div className={cn('px-6 py-4', className)}>{children}</div>;
}

// ── CardFooter ────────────────────────────────────────────────────────────────

interface CardFooterProps {
  children: React.ReactNode;
  className?: string;
}

export function CardFooter({ children, className }: CardFooterProps) {
  return (
    <div className={cn('border-t border-slate-200 px-6 py-4', className)}>{children}</div>
  );
}
