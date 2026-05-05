'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { ArrowLeftIcon } from '@heroicons/react/20/solid';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { casesApi } from '@/lib/api/index';
import type { CaseOut } from '@/types/api';
import { Step2Upload } from './new/Step2Upload';

export function AddUploadContent({ caseId }: { caseId: string }) {
  const router = useRouter();
  const [caseRow, setCaseRow] = useState<CaseOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await casesApi.getCase(caseId);
        if (alive) setCaseRow(data);
      } catch (err) {
        if (!alive) return;
        if (
          axios.isAxiosError(err) &&
          (err.response?.status === 404 || err.response?.status === 403)
        ) {
          setNotFound(true);
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [caseId]);

  if (loading) {
    return (
      <Card className="flex items-center justify-center py-16">
        <Spinner size="lg" />
      </Card>
    );
  }

  if (notFound || !caseRow) {
    return (
      <Card className="flex flex-col items-center gap-3 py-16 text-center">
        <h2 className="text-lg font-semibold text-slate-900">Case not found</h2>
        <p className="max-w-md text-sm text-slate-500">
          The case does not exist or you do not have permission to view it.
        </p>
        <Link
          href="/dashboard"
          className="text-sm font-medium text-primary-700 hover:underline"
        >
          Back to dashboard
        </Link>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/cases/${caseId}`}
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" aria-hidden="true" />
        Back to case
      </Link>

      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Add uploads</h1>
        <p className="mt-1 text-sm text-slate-500">
          Adding to case{' '}
          <span className="font-medium text-slate-700">
            {caseRow.patient_code ?? '—'}
          </span>
        </p>
      </div>

      <Step2Upload
        ensureCaseId={async () => caseId}
        onAllUploaded={(id) => router.replace(`/cases/${id}?from=upload`)}
      />
    </div>
  );
}
