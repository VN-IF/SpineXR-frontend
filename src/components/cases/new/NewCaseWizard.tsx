'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Step1CaseInfo } from './Step1CaseInfo';
import { Step2Upload } from './Step2Upload';
import { Stepper } from './Stepper';

const STEPS = ['Case info', 'Upload images'] as const;

export function NewCaseWizard() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [caseId, setCaseId] = useState<string | null>(null);
  const [step1Values, setStep1Values] = useState({ patient_code: '', notes: '' });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-slate-900">New case</h1>
        <Stepper current={step} steps={STEPS} />
      </div>

      {step === 1 && (
        <Step1CaseInfo
          initial={step1Values}
          onCreated={(id, values) => {
            setCaseId(id);
            setStep1Values(values);
            setStep(2);
          }}
        />
      )}

      {step === 2 && caseId && (
        <Step2Upload
          caseId={caseId}
          onAllUploaded={() => router.replace(`/cases/${caseId}?from=upload`)}
        />
      )}
    </div>
  );
}
