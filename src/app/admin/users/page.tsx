import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { AdminUsersContent } from '@/components/admin/AdminUsersContent';

export const metadata: Metadata = {
  title: 'Users | Admin | SpineXR',
};

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <Card className="flex items-center justify-center py-16">
          <Spinner size="lg" />
        </Card>
      }
    >
      <AdminUsersContent />
    </Suspense>
  );
}
