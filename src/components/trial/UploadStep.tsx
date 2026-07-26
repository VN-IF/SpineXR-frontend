'use client';

import { useRef, useState } from 'react';
import { ExclamationTriangleIcon, PhotoIcon, ShieldCheckIcon } from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/button';
import type { TrialTranslator } from '@/lib/i18n/trial';

interface UploadStepProps {
  t: TrialTranslator;
  error: string | null;
  onFile: (file: File) => void;
}

export function UploadStep({ t, error, onFile }: UploadStepProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  function pick(files: FileList | null) {
    const file = files?.[0];
    if (file) onFile(file);
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          pick(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center gap-4 rounded-xl border-2 border-dashed px-6 py-14 text-center transition-colors ${
          dragOver ? 'border-primary-500 bg-primary-50' : 'border-slate-300 bg-white'
        }`}
      >
        <PhotoIcon className="h-12 w-12 text-slate-300" aria-hidden="true" />
        <div>
          <p className="text-sm font-medium text-slate-700">{t('uploadTitle')}</p>
          <p className="mt-1 text-sm text-slate-500">{t('uploadPrompt')}</p>
        </div>
        <Button onClick={() => inputRef.current?.click()}>{t('uploadChoose')}</Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png"
          className="hidden"
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = '';
          }}
        />
        <p className="text-xs text-slate-400">{t('uploadFormats')}</p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-md border border-status-danger bg-status-danger-light px-3 py-2 text-sm text-status-danger-text">
          <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-start gap-2 rounded-md border border-status-info bg-status-info-light px-3 py-2 text-xs text-status-info-text">
        <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{t('uploadDeidNotice')}</span>
      </div>
    </div>
  );
}
