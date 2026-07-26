'use client';

import { useEffect, useRef, useState } from 'react';
import { ExclamationTriangleIcon, PaperAirplaneIcon } from '@heroicons/react/20/solid';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { TrialTranslator } from '@/lib/i18n/trial';
import type { TrialChatMessage } from '@/types/api';

interface ChatState {
  messages: TrialChatMessage[];
  streaming: boolean;
  error: string | null;
}

interface ChatPanelProps {
  chat: ChatState;
  t: TrialTranslator;
  onSend: (text: string) => void;
  onRetry: () => void;
}

export function ChatPanel({ chat, t, onSend, onRetry }: ChatPanelProps) {
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Keep the latest message in view as tokens stream in.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [chat.messages]);

  function submit() {
    const text = draft.trim();
    if (!text || chat.streaming) return;
    onSend(text);
    setDraft('');
  }

  return (
    <div className="flex h-full flex-col">
      {/* PII guidance — always visible above the conversation. */}
      <div className="flex items-start gap-2 rounded-md border border-status-warning bg-status-warning-light px-3 py-2 text-[11px] text-status-warning-text">
        <ExclamationTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{t('chatPiiWarning')}</span>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1">
        {chat.messages.length === 0 && !chat.error && (
          <p className="py-8 text-center text-sm text-slate-400">{t('chatEmpty')}</p>
        )}

        {chat.messages.map((m, i) => (
          <ChatBubble key={i} message={m} streaming={chat.streaming && i === chat.messages.length - 1} />
        ))}

        {chat.error && (
          <div className="flex flex-col items-start gap-2 rounded-md border border-status-danger bg-status-danger-light px-3 py-2 text-xs text-status-danger-text">
            <span>{t('chatError')}</span>
            <Button size="sm" variant="secondary" onClick={onRetry}>
              {t('retry')}
            </Button>
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="mt-3 flex items-end gap-2">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={2}
          placeholder={t('chatPlaceholder')}
          className="min-h-[42px] flex-1 resize-none rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600"
        />
        <Button
          onClick={submit}
          disabled={chat.streaming || draft.trim().length === 0}
          aria-label={t('chatSend')}
          className="h-[42px]"
        >
          {chat.streaming ? <Spinner size="sm" /> : <PaperAirplaneIcon className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}

function ChatBubble({ message, streaming }: { message: TrialChatMessage; streaming: boolean }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${
          isUser ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-800'
        }`}
      >
        {message.content}
        {streaming && message.content === '' && <Spinner size="sm" className="my-0.5" />}
        {streaming && message.content !== '' && (
          <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-slate-400 align-middle" />
        )}
      </div>
    </div>
  );
}
