'use client';

import { useState } from 'react';
import {
  ArrowPathIcon,
  ClipboardDocumentIcon,
  DocumentArrowDownIcon,
  DocumentTextIcon,
} from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/button';
import type { TrialTranslator } from '@/lib/i18n/trial';
import { exportReportDocx, exportReportPdf, type ReportExportData } from '@/lib/report-export';
import { toast } from '@/lib/toast';
import type { TrialReportResponse } from '@/types/api';

interface ReportPanelProps {
  report: TrialReportResponse | null;
  loading: boolean;
  error: string | null;
  onGenerate: () => void;
  t: TrialTranslator;
  docTitle: string;
  disclaimerText: string;
}

export function ReportPanel({
  report,
  loading,
  error,
  onGenerate,
  t,
  docTitle,
  disclaimerText,
}: ReportPanelProps) {
  const [copied, setCopied] = useState(false);

  const verdictEntries = report ? Object.entries(report.verdict ?? {}) : [];

  function buildExportData(): ReportExportData {
    return {
      title: docTitle,
      reportText: report?.text ?? '',
      verdictHeading: t('reportVerdict'),
      verdict: report?.verdict ?? {},
      disclaimer: disclaimerText,
    };
  }

  async function copy() {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(report.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(t('reportError'));
    }
  }

  async function exportAs(kind: 'pdf' | 'docx') {
    try {
      if (kind === 'pdf') await exportReportPdf(buildExportData());
      else await exportReportDocx(buildExportData());
    } catch {
      toast.error(t('reportError'));
    }
  }

  if (!report && !loading && !error) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <DocumentTextIcon className="h-10 w-10 text-slate-300" aria-hidden="true" />
        <p className="text-sm text-slate-500">{t('reportEmpty')}</p>
        <Button onClick={onGenerate}>{t('reportGenerate')}</Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <Button loading disabled>
          {t('reportGenerating')}
        </Button>
      </div>
    );
  }

  if (error && !report) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-sm text-status-danger-text">{error}</p>
        <Button onClick={onGenerate} leftIcon={<ArrowPathIcon className="h-4 w-4" />}>
          {t('retry')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" onClick={onGenerate} leftIcon={<ArrowPathIcon className="h-4 w-4" />}>
          {t('reportRegenerate')}
        </Button>
        <Button size="sm" variant="ghost" onClick={copy} leftIcon={<ClipboardDocumentIcon className="h-4 w-4" />}>
          {copied ? t('reportCopied') : t('reportCopy')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => void exportAs('pdf')}
          leftIcon={<DocumentArrowDownIcon className="h-4 w-4" />}
        >
          {t('reportExportPdf')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => void exportAs('docx')}
          leftIcon={<DocumentArrowDownIcon className="h-4 w-4" />}
        >
          {t('reportExportWord')}
        </Button>
      </div>

      {/* Report body */}
      <div className="whitespace-pre-wrap rounded-md border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800">
        {report?.text}
      </div>

      {/* Verdict */}
      {verdictEntries.length > 0 && (
        <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            {t('reportVerdict')}
          </p>
          <dl className="grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
            {verdictEntries.map(([key, value]) => (
              <div key={key} className="flex gap-2">
                <dt className="font-medium text-slate-600">{key}:</dt>
                <dd className="text-slate-800">
                  {value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
