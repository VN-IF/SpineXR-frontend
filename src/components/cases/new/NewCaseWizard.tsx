'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { casesApi } from '@/lib/api/index';
import { toast } from '@/lib/toast';
import { Step1CaseInfo } from './Step1CaseInfo';
import { Step2Upload } from './Step2Upload';
import { Stepper } from './Stepper';

const STEPS = ['Case info', 'Upload images'] as const;

export function NewCaseWizard() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  // Held until the user actually clicks "Start analysis" — that is when we
  // commit the case to the DB (deferred to keep abandoned wizards from
  // creating empty cases).
  const [caseId, setCaseId] = useState<string | null>(null);
  const [step1Values, setStep1Values] = useState({ patient_code: '', notes: '' });

  const ensureCaseId = useCallback(async (): Promise<string> => {
    if (caseId) return caseId;
    try {
      const created = await casesApi.createCase({
        patient_code: step1Values.patient_code,
        ...(step1Values.notes ? { notes: step1Values.notes } : {}),
      });
      setCaseId(created.id);
      return created.id;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        toast.error('A case with this patient code already exists.');
      } else {
        toast.error('Failed to create case. Please try again.');
      }
      throw err;
    }
  }, [caseId, step1Values]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-900">New case</h1>
        <Stepper current={step} steps={STEPS} />
      </div>

      {step === 1 && (
        <Step1CaseInfo
          initial={step1Values}
          onCancel={() => router.push('/dashboard')}
          onNext={(values) => {
            setStep1Values(values);
            setStep(2);
          }}
        />
      )}

      {step === 2 && (
        <Step2Upload
          ensureCaseId={ensureCaseId}
          onBack={() => setStep(1)}
          onAllUploaded={(id) => router.replace(`/cases/${id}?from=upload`)}
        />
      )}
    </div>
  );
}
