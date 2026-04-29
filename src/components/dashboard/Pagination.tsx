import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/button';

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  itemLabel = 'cases',
}: PaginationProps) {
  const totalPages = Math.ceil(total / pageSize);
  const from = Math.min((page - 1) * pageSize + 1, total);
  const to = Math.min(page * pageSize, total);

  if (total === 0) return null;

  return (
    <div className="flex items-center justify-between px-1">
      {/* Summary */}
      <p className="text-sm text-slate-600">
        Displaying{' '}
        <span className="font-semibold text-slate-900">
          {from}–{to}
        </span>{' '}
        of{' '}
        <span className="font-semibold text-slate-900">{total}</span> {itemLabel}
      </p>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <Button
          id="pagination-prev"
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          leftIcon={<ChevronLeftIcon className="h-4 w-4" />}
          aria-label="Previous page"
        >
          Previous
        </Button>

        <span className="min-w-[4rem] text-center text-sm font-medium text-slate-700">
          {page} / {totalPages}
        </span>

        <Button
          id="pagination-next"
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          rightIcon={<ChevronRightIcon className="h-4 w-4" />}
          aria-label="Next page"
        >
          Next
        </Button>
      </div>
    </div>
  );
}
