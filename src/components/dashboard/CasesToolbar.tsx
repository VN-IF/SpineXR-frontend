'use client';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { MagnifyingGlassIcon, PlusIcon, FunnelIcon } from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { CaseStatus } from '@/types/api';

type StatusFilter = CaseStatus | '';

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'open', label: 'Đang mở' },
  { value: 'completed', label: 'Hoàn thành' },
];

interface CasesToolbarProps {
  search: string;
  status: StatusFilter;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: StatusFilter) => void;
}

export function CasesToolbar({
  search,
  status,
  onSearchChange,
  onStatusChange,
}: CasesToolbarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Create button */}
      <Link href="/cases/new" id="create-case-link">
        <Button
          id="create-case-btn"
          variant="primary"
          size="md"
          leftIcon={<PlusIcon className="h-4 w-4" />}
        >
          Tạo case mới
        </Button>
      </Link>

      {/* Filters */}
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
        {/* Search */}
        <div className="w-full sm:max-w-xs">
          <Input
            id="case-search"
            type="search"
            placeholder="Tìm theo mã ca…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftAddon={<MagnifyingGlassIcon className="h-4 w-4" />}
            aria-label="Tìm kiếm case"
          />
        </div>

        {/* Status dropdown */}
        <div className="relative">
          <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <FunnelIcon className="h-4 w-4" />
          </div>
          <select
            id="status-filter"
            value={status}
            onChange={(e) => onStatusChange(e.target.value as StatusFilter)}
            aria-label="Lọc theo trạng thái"
            className="h-10 w-full rounded border border-slate-300 bg-white py-2 pl-9 pr-8 text-sm text-slate-900 transition-colors hover:border-slate-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600 sm:w-auto"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
