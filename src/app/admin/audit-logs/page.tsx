import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { AuditLogsContent } from '@/components/admin/AuditLogsContent';

export const metadata: Metadata = {
  title: 'Audit logs | Admin | SpineXR',
};

export default function AdminAuditLogsPage() {
  return (
    <Suspense
      fallback={
        <Card className="flex items-center justify-center py-16">
          <Spinner size="lg" />
        </Card>
      }
    >
      <AuditLogsContent />
    </Suspense>
  );
}
