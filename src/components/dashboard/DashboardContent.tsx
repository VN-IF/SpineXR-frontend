'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { ArrowPathIcon } from '@heroicons/react/20/solid';
import { casesApi } from '@/lib/api/index';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { CasesToolbar } from './CasesToolbar';
import { CasesTable } from './CasesTable';
import { CasesTableSkeleton } from './CasesTableSkeleton';
import { EmptyState } from './EmptyState';
import { Pagination } from './Pagination';
import type { CaseOut, CaseStatus, PaginatedResponse } from '@/types/api';

const PAGE_SIZE = 20;
const REFRESH_INTERVAL_MS = 10_000;

type StatusFilter = CaseStatus | '';

// ── URL helpers ───────────────────────────────────────────────────────────────

function readParams(sp: URLSearchParams) {
  return {
    page: Math.max(1, parseInt(sp.get('page') ?? '1', 10)),
    status: (sp.get('status') ?? '') as StatusFilter,
    search: sp.get('search') ?? '',
  };
}

// ── Component ─────────────────────────────────────────────────────────────────

export function DashboardContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Read controlled values from URL
  const { page, status, search: searchFromUrl } = readParams(searchParams);

  // Local input state so typing feels instant; URL is updated after debounce
  const [searchInput, setSearchInput] = useState(searchFromUrl);
  const debouncedSearch = useDebouncedValue(searchInput, 300);

  // Sync searchInput when URL changes externally (e.g. browser back/forward)
  useEffect(() => {
    setSearchInput(searchFromUrl);
  }, [searchFromUrl]);

  // ── Data fetching ──────────────────────────────────────────────────────────

  const [result, setResult] = useState<PaginatedResponse<CaseOut> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef(false);

  const fetchCases = useCallback(async () => {
    abortRef.current = false;
    setLoading(true);
    setError(null);

    let redirecting = false;
    try {
      const data = await casesApi.listCases({
        page,
        status: status || undefined,
        search: debouncedSearch || undefined,
      });
      if (!abortRef.current) {
        const totalPages = Math.ceil(data.total / PAGE_SIZE);
        if (data.total > 0 && page > totalPages) {
          redirecting = true;
          const params = new URLSearchParams(searchParams.toString());
          params.set('page', String(totalPages));
          router.replace(`${pathname}?${params.toString()}`, { scroll: false });
          return;
        }
        setResult(data);
      }
    } catch {
      if (!abortRef.current) setError('Không thể tải danh sách cases.');
    } finally {
      if (!abortRef.current && !redirecting) setLoading(false);
    }
  }, [page, status, debouncedSearch, router, pathname, searchParams]);

  useEffect(() => {
    void fetchCases();
    return () => {
      abortRef.current = true;
    };
  }, [fetchCases]);

  // ── Auto-refresh when there are open cases ─────────────────────────────────

  const hasOpenCases = result?.items.some((c) => c.status === 'open') ?? false;

  useEffect(() => {
    if (!hasOpenCases) return;

    const timer = setInterval(() => {
      void fetchCases();
    }, REFRESH_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [hasOpenCases, fetchCases]);

  // ── URL update helpers ─────────────────────────────────────────────────────

  function pushParams(overrides: Record<string, string | number | undefined>) {
    const params = new URLSearchParams(searchParams.toString());

    for (const [key, val] of Object.entries(overrides)) {
      if (val === undefined || val === '') {
        params.delete(key);
      } else {
        params.set(key, String(val));
      }
    }

    // Always reset to page 1 when filters change (unless page itself changes)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function handleStatusChange(value: StatusFilter) {
    pushParams({ status: value, page: 1 });
  }

  function handleSearchChange(value: string) {
    setSearchInput(value);
  }

  // Debounced search → update URL
  useEffect(() => {
    // Skip on first mount if url already matches
    if (debouncedSearch === searchFromUrl) return;
    pushParams({ search: debouncedSearch, page: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  function handlePageChange(newPage: number) {
    pushParams({ page: newPage });
  }

  // ── Derived state ──────────────────────────────────────────────────────────

  const isFiltered = Boolean(status || debouncedSearch);
  const isEmpty = !loading && !error && result?.items.length === 0;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-6">
      {/* Toolbar */}
      <CasesToolbar
        search={searchInput}
        status={status}
        onSearchChange={handleSearchChange}
        onStatusChange={handleStatusChange}
      />

      {/* Auto-refresh indicator */}
      {hasOpenCases && (
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <ArrowPathIcon className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Tự động làm mới sau mỗi 10 giây
        </div>
      )}

      {/* Content area */}
      {loading && <CasesTableSkeleton />}

      {!loading && error && (
        <div className="rounded-lg border border-status-danger-light bg-status-danger-light px-4 py-3 text-sm text-status-danger-text">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {isEmpty ? (
            <EmptyState isFiltered={isFiltered} />
          ) : (
            <CasesTable cases={result!.items} />
          )}

          {result && result.total > 0 && (
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={result.total}
              onPageChange={handlePageChange}
            />
          )}
        </>
      )}
    </div>
  );
}
