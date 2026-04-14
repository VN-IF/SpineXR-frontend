import Link from 'next/link';
import { ClipboardDocumentListIcon } from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { PlusIcon } from '@heroicons/react/20/solid';

interface EmptyStateProps {
  /** true when a filter/search is active so we show a different message */
  isFiltered?: boolean;
}

export function EmptyState({ isFiltered = false }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-200 bg-white py-20 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
        <ClipboardDocumentListIcon className="h-8 w-8 text-slate-400" />
      </div>

      <h3 className="mt-5 text-base font-semibold text-slate-900">
        {isFiltered ? 'Không tìm thấy case nào' : 'Chưa có case nào'}
      </h3>

      <p className="mt-1.5 max-w-xs text-sm text-slate-500">
        {isFiltered
          ? 'Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm.'
          : 'Hãy tạo case đầu tiên để bắt đầu phân tích X-quang cột sống.'}
      </p>

      {!isFiltered && (
        <Link href="/cases/new" className="mt-6" id="empty-create-case-link">
          <Button
            id="empty-create-case-btn"
            variant="primary"
            leftIcon={<PlusIcon className="h-4 w-4" />}
          >
            Tạo case mới
          </Button>
        </Link>
      )}
    </div>
  );
}
