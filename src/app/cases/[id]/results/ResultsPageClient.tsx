'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import axios from 'axios';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { uploadsApi } from '@/lib/api/index';
import { ResultsContent } from '@/components/results/ResultsContent';

// Resolves the `?upload=:id` query param. When missing, fetches the case's
// uploads and replaces the URL with the first one (per FE-06 spec). On 404 /
// 403 we redirect to /dashboard so unauthorized cases never reach the viewer.
export function ResultsPageClient({ caseId }: { caseId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryUpload = searchParams.get('upload');

  const [resolvedUploadId, setResolvedUploadId] = useState<string | null>(
    queryUpload,
  );
  const [resolving, setResolving] = useState(!queryUpload);
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    if (queryUpload) {
      setResolvedUploadId(queryUpload);
      setResolving(false);
      return;
    }
    let alive = true;
    setResolving(true);
    (async () => {
      try {
        const list = await uploadsApi.listUploads(caseId);
        if (!alive) return;
        if (list.length === 0) {
          setEmpty(true);
          return;
        }
        const first = list[0].id;
        // Replace URL so refresh / share preserves the choice.
        router.replace(`/cases/${caseId}/results?upload=${first}`);
        setResolvedUploadId(first);
      } catch (err) {
        if (!alive) return;
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        if (status === 404 || status === 403) {
          router.replace('/dashboard');
          return;
        }
        setEmpty(true); // generic fallthrough — surfaces empty UI
      } finally {
        if (alive) setResolving(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [caseId, queryUpload, router]);

  if (resolving) {
    return (
      <Card className="flex items-center justify-center py-16">
        <Spinner size="lg" />
      </Card>
    );
  }

  if (empty) {
    return (
      <Card className="flex flex-col items-center gap-4 py-16 text-center">
        <h2 className="text-lg font-semibold text-slate-900">No images yet</h2>
        <p className="max-w-md text-sm text-slate-500">
          This case has no images to analyse. Please upload images first.
        </p>
        <Button
          variant="primary"
          size="sm"
          onClick={() => router.replace(`/cases/${caseId}/upload`)}
        >
          Upload images
        </Button>
      </Card>
    );
  }

  if (!resolvedUploadId) return null;

  return <ResultsContent caseId={caseId} uploadId={resolvedUploadId} />;
}
