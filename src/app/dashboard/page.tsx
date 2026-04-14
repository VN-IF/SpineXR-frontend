import { Suspense } from 'react';
import { DashboardContent } from '@/components/dashboard/DashboardContent';
import { CasesTableSkeleton } from '@/components/dashboard/CasesTableSkeleton';

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Danh sách cases
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Tất cả các ca chẩn đoán X-quang cột sống của bạn
        </p>
      </div>

      {/*
        DashboardContent uses useSearchParams() which suspends during prerendering.
        The Suspense boundary here shows a skeleton until the client hydrates.
      */}
      <Suspense fallback={<CasesTableSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
