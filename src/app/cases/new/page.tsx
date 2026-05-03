import type { Metadata } from 'next';
import { NewCaseWizard } from '@/components/cases/new/NewCaseWizard';

export const metadata: Metadata = {
  title: 'New case | SpineXR',
};

export default function NewCasePage() {
  return <NewCaseWizard />;
}
