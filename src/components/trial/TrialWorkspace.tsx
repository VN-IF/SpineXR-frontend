'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import {
  ArrowPathIcon,
  ChatBubbleLeftRightIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  ListBulletIcon,
} from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { trialApi } from '@/lib/api/index';
import { checkFile, isDeidEnabled, type ImageKind } from '@/lib/deid';
import { createTranslator } from '@/lib/i18n/trial';
import { useTrialSession } from '@/hooks/useTrialSession';
import type { TrialErrorCode } from '@/types/api';
import { ChatPanel } from './ChatPanel';
import { DeidEditor } from './DeidEditor';
import { DetectionsPanel } from './DetectionsPanel';
import { Disclaimer } from './Disclaimer';
import { FeedbackModal } from './FeedbackModal';
import { LanguageSelector } from './LanguageSelector';
import { ReportPanel } from './ReportPanel';
import { TrialImageViewer } from './TrialImageViewer';
import { UploadStep } from './UploadStep';

type Tab = 'findings' | 'chat' | 'report';

interface PendingFile {
  file: File;
  kind: ImageKind;
}

export function TrialWorkspace() {
  const { state, actions } = useTrialSession('vi');
  const t = useMemo(() => createTranslator(state.language), [state.language]);

  const [pending, setPending] = useState<PendingFile | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('findings');
  const [selectedDetection, setSelectedDetection] = useState<number | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const lastFileRef = useRef<File | null>(null);
  const chatAbortRef = useRef<AbortController | null>(null);

  // Revoke the previous object URL whenever the image changes / on unmount —
  // the de-identified patient image must not linger in memory.
  useEffect(() => {
    const url = state.image?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [state.image?.url]);

  // Abort any in-flight chat stream when the workspace unmounts.
  useEffect(() => () => chatAbortRef.current?.abort(), []);

  // ── File intake → de-id → inference ─────────────────────────────────────────
  async function handleFile(file: File) {
    setUploadError(null);
    const check = await checkFile(file);
    if (!check.ok) {
      const map: Record<typeof check.reason, string> = {
        dicom: t('errDicom'),
        unsupported: t('errUnsupported'),
        too_large: t('errTooLarge'),
        read_error: t('errRead'),
      };
      setUploadError(map[check.reason]);
      return;
    }
    if (isDeidEnabled()) {
      setPending({ file, kind: check.kind });
    } else {
      analyze(file, check.kind);
    }
  }

  function handleDeidConfirm(deidFile: File) {
    const kind = pending?.kind ?? 'jpeg';
    setPending(null);
    analyze(deidFile, kind);
  }

  function analyze(file: File, _kind: ImageKind) {
    const url = URL.createObjectURL(file);
    lastFileRef.current = file;
    setActiveTab('findings');
    setSelectedDetection(null);
    setReportError(null);
    actions.beginAnalyze({ url, filename: file.name });
    void runInfer(file);
  }

  async function runInfer(file: File) {
    try {
      const result = await trialApi.infer(file);
      actions.inferSuccess(result);
    } catch (err) {
      actions.inferFailure(mapInferError(err));
    }
  }

  function mapInferError(err: unknown): string {
    if (axios.isAxiosError(err)) {
      const code = err.response?.data?.error_code as TrialErrorCode | undefined;
      switch (code) {
        case 'DEID_INCIDENT':
          return t('errDeidIncident');
        case 'FILE_TOO_LARGE':
          return t('errTooLarge');
        case 'AI_TIMEOUT':
          return t('errTimeout');
        case 'AI_INFERENCE_FAILED':
        case 'AI_DISPATCH_FAILED':
        case 'AI_INVALID_RESPONSE':
          return t('errInference');
      }
    }
    return t('errInferGeneric');
  }

  function retryInfer() {
    if (!lastFileRef.current) return;
    actions.retryAnalyze();
    void runInfer(lastFileRef.current);
  }

  function newImage() {
    chatAbortRef.current?.abort();
    lastFileRef.current = null;
    setPending(null);
    setUploadError(null);
    setActiveTab('findings');
    setSelectedDetection(null);
    setReportError(null);
    actions.reset();
  }

  // ── Chat ────────────────────────────────────────────────────────────────────
  function streamReply(history: typeof state.chat.messages, message: string) {
    if (!state.result) return;
    chatAbortRef.current?.abort();
    const controller = new AbortController();
    chatAbortRef.current = controller;
    void trialApi.streamChat(
      { result_json: state.result, history, message, language: state.language },
      {
        onToken: actions.chatToken,
        onDone: actions.chatDone,
        onError: (m) => actions.chatFailure(m),
        signal: controller.signal,
      },
    );
  }

  function sendChat(text: string) {
    const history = state.chat.messages;
    actions.chatSend(text);
    streamReply(history, text);
  }

  function retryChat() {
    const msgs = state.chat.messages;
    let lastUserIdx = -1;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === 'user') {
        lastUserIdx = i;
        break;
      }
    }
    if (lastUserIdx === -1) return;
    const history = msgs.slice(0, lastUserIdx);
    actions.chatRetry();
    streamReply(history, msgs[lastUserIdx].content);
  }

  // ── Report ──────────────────────────────────────────────────────────────────
  async function generateReport() {
    if (!state.result) return;
    setReportLoading(true);
    setReportError(null);
    try {
      const res = await trialApi.report(state.result, state.language);
      actions.setReport(res);
    } catch {
      setReportError(t('reportError'));
    } finally {
      setReportLoading(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────────
  const showWorkspace = state.phase !== 'upload' && !pending;

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{t('workspaceTitle')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{t('workspaceSubtitle')}</p>
        </div>
        <div className="flex items-center gap-3">
          <LanguageSelector value={state.language} onChange={actions.setLanguage} label={t('languageLabel')} />
          <Button variant="ghost" size="sm" onClick={() => setFeedbackOpen(true)}>
            {t('feedbackOpen')}
          </Button>
          {(showWorkspace || pending) && (
            <Button variant="secondary" size="sm" onClick={newImage} leftIcon={<ArrowPathIcon className="h-4 w-4" />}>
              {t('newImage')}
            </Button>
          )}
        </div>
      </header>

      {/* Body */}
      {pending ? (
        <DeidEditor
          file={pending.file}
          kind={pending.kind}
          t={t}
          onConfirm={handleDeidConfirm}
          onCancel={() => setPending(null)}
        />
      ) : !showWorkspace ? (
        <UploadStep t={t} error={uploadError} onFile={(f) => void handleFile(f)} />
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row">
          {/* Left: image + overlay */}
          <div className="min-w-0 flex-1">
            <TrialImageViewer
              previewUrl={state.image!.url}
              resultJson={state.phase === 'ready' ? state.result : null}
              language={state.language}
              selectedIndex={selectedDetection}
              onSelectDetection={setSelectedDetection}
              forceHideBoxes={state.phase !== 'ready'}
              overlay={
                state.phase === 'analyzing' ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/70 text-white">
                    <Spinner size="lg" />
                    <p className="text-sm">{t('analyzing')}</p>
                  </div>
                ) : state.phase === 'error' ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/80 px-6 text-center text-white">
                    <ExclamationTriangleIcon className="h-10 w-10 text-status-warning" aria-hidden="true" />
                    <p className="max-w-md text-sm">{state.inferError}</p>
                    <Button size="sm" onClick={retryInfer} leftIcon={<ArrowPathIcon className="h-4 w-4" />}>
                      {t('retry')}
                    </Button>
                  </div>
                ) : null
              }
            />
          </div>

          {/* Right: tabbed panel */}
          <aside className="flex h-[600px] w-full flex-col rounded-lg border border-slate-200 bg-white shadow-card lg:h-[720px] lg:w-96">
            <TabBar activeTab={activeTab} onChange={setActiveTab} ready={state.phase === 'ready'} t={t} />

            <div className="flex-1 overflow-y-auto px-4 py-3">
              {activeTab === 'findings' && (
                <DetectionsPanel
                  detections={state.result?.detections ?? []}
                  language={state.language}
                  selectedIndex={selectedDetection}
                  onSelect={setSelectedDetection}
                  t={t}
                />
              )}
              {activeTab === 'chat' && (
                <ChatPanel chat={state.chat} t={t} onSend={sendChat} onRetry={retryChat} />
              )}
              {activeTab === 'report' && (
                <ReportPanel
                  report={state.report}
                  loading={reportLoading}
                  error={reportError}
                  onGenerate={() => void generateReport()}
                  t={t}
                  docTitle={t('reportDocTitle')}
                  disclaimerText={t('disclaimer')}
                />
              )}
            </div>

            <Disclaimer text={t('disclaimer')} />
          </aside>
        </div>
      )}

      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} t={t} />
    </div>
  );
}

function TabBar({
  activeTab,
  onChange,
  ready,
  t,
}: {
  activeTab: Tab;
  onChange: (tab: Tab) => void;
  ready: boolean;
  t: ReturnType<typeof createTranslator>;
}) {
  const tabs: { key: Tab; label: string; icon: React.ReactNode; disabled?: boolean }[] = [
    { key: 'findings', label: t('tabFindings'), icon: <ListBulletIcon className="h-4 w-4" /> },
    { key: 'chat', label: t('tabChat'), icon: <ChatBubbleLeftRightIcon className="h-4 w-4" />, disabled: !ready },
    { key: 'report', label: t('tabReport'), icon: <DocumentTextIcon className="h-4 w-4" />, disabled: !ready },
  ];

  return (
    <div className="flex border-b border-slate-200">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          disabled={tab.disabled}
          onClick={() => onChange(tab.key)}
          className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 ${
            activeTab === tab.key
              ? 'border-primary-600 text-primary-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          {tab.icon}
          {tab.label}
        </button>
      ))}
    </div>
  );
}
