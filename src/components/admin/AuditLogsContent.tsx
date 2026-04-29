'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Pagination } from '@/components/dashboard/Pagination';
import { adminApi } from '@/lib/api/index';
import type { AuditLogListResponse } from '@/types/api';
import { AuditLogsTable } from './AuditLogsTable';

const PAGE_SIZE = 20;

export function AuditLogsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10));

  const [result, setResult] = useState<AuditLogListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef(false);

  const fetchLogs = useCallback(async () => {
    abortRef.current = false;
    setLoading(true);
    setError(null);
    try {
      const data = await adminApi.listAuditLogs({ page, page_size: PAGE_SIZE });
      if (!abortRef.current) {
        const totalPages = Math.ceil(data.total / PAGE_SIZE);
        if (data.total > 0 && page > totalPages) {
          const params = new URLSearchParams(searchParams.toString());
          params.set('page', String(totalPages));
          router.replace(`${pathname}?${params.toString()}`, { scroll: false });
          return;
        }
        setResult(data);
      }
    } catch {
      if (!abortRef.current) setError('Failed to load audit logs.');
    } finally {
      if (!abortRef.current) setLoading(false);
    }
  }, [page, router, pathname, searchParams]);

  useEffect(() => {
    void fetchLogs();
    return () => {
      abortRef.current = true;
    };
  }, [fetchLogs]);

  function handlePageChange(nextPage: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(nextPage));
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const items = result?.items ?? [];
  const isEmpty = !loading && !error && items.length === 0;

  return (
    <div className="flex flex-col gap-6">
      {loading && (
        <Card className="flex items-center justify-center py-16">
          <Spinner size="lg" />
        </Card>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-status-danger-light bg-status-danger-light px-4 py-3 text-sm text-status-danger-text">
          {error}
        </div>
      )}

      {!loading && !error && (
        <>
          {isEmpty ? (
            <Card className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <p className="text-sm font-medium text-slate-700">No audit logs yet</p>
              <p className="text-xs text-slate-500">
                Admin actions will be recorded here.
              </p>
            </Card>
          ) : (
            <AuditLogsTable logs={items} />
          )}

          {result && result.total > 0 && (
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={result.total}
              onPageChange={handlePageChange}
              itemLabel="logs"
            />
          )}
        </>
      )}
    </div>
  );
}
