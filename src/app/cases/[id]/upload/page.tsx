import type { Metadata } from 'next';
import { AddUploadContent } from '@/components/cases/AddUploadContent';

export const metadata: Metadata = {
  title: 'Add upload | SpineXR',
};

export default async function AddUploadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AddUploadContent caseId={id} />;
}
