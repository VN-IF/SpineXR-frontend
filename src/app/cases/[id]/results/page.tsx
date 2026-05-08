import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { ResultsPageClient } from './ResultsPageClient';

export const metadata: Metadata = {
  title: 'Analysis results | SpineXR',
};

export default async function ResultsPage({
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
      <ResultsPageClient caseId={id} />
    </Suspense>
  );
}
