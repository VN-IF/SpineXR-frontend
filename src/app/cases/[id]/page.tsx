import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { CaseDetailContent } from '@/components/cases/CaseDetailContent';

export const metadata: Metadata = {
  title: 'Case detail | SpineXR',
};

export default async function CaseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <Card className="flex items-center justify-center py-16">
          <Spinner size="lg" />
        </Card>
      }
    >
      <CaseDetailContent caseId={id} />
    </Suspense>
  );
}
