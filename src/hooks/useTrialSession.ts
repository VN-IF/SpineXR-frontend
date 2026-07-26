'use client';

import { useMemo, useReducer } from 'react';
import type {
  ResultJson,
  TrialChatMessage,
  TrialLanguage,
  TrialReportResponse,
} from '@/types/api';

// In-memory session state for the Phase-1 trial flow. Deliberately NOT a
// Zustand store: this holds a de-identified patient image (object URL) and chat
// history that must NOT survive leaving the workspace. Local reducer state is
// garbage-collected on unmount; the workspace also revokes the object URL. No
// persistence, no localStorage — reload clears everything (accepted per spec).

export type TrialPhase = 'upload' | 'analyzing' | 'error' | 'ready';

export interface TrialImage {
  /** Object URL of the de-identified blob (same-origin, no CORS). */
  url: string;
  filename: string;
}

interface ChatState {
  messages: TrialChatMessage[];
  streaming: boolean;
  error: string | null;
}

interface TrialState {
  language: TrialLanguage;
  phase: TrialPhase;
  image: TrialImage | null;
  result: ResultJson | null;
  inferError: string | null;
  chat: ChatState;
  report: TrialReportResponse | null;
}

type Action =
  | { type: 'setLanguage'; language: TrialLanguage }
  | { type: 'beginAnalyze'; image: TrialImage }
  | { type: 'retryAnalyze' }
  | { type: 'inferSuccess'; result: ResultJson }
  | { type: 'inferFailure'; message: string }
  | { type: 'reset' }
  | { type: 'chatSend'; content: string }
  | { type: 'chatRetry' }
  | { type: 'chatToken'; text: string }
  | { type: 'chatDone' }
  | { type: 'chatFailure'; message: string }
  | { type: 'setReport'; report: TrialReportResponse };

const EMPTY_CHAT: ChatState = { messages: [], streaming: false, error: null };

function initialState(language: TrialLanguage): TrialState {
  return {
    language,
    phase: 'upload',
    image: null,
    result: null,
    inferError: null,
    chat: EMPTY_CHAT,
    report: null,
  };
}

function reducer(state: TrialState, action: Action): TrialState {
  switch (action.type) {
    case 'setLanguage':
      return { ...state, language: action.language };

    case 'beginAnalyze':
      return {
        ...state,
        phase: 'analyzing',
        image: action.image,
        result: null,
        inferError: null,
        chat: EMPTY_CHAT,
        report: null,
      };

    case 'retryAnalyze':
      return { ...state, phase: 'analyzing', inferError: null };

    case 'inferSuccess':
      return { ...state, phase: 'ready', result: action.result, inferError: null };

    case 'inferFailure':
      return { ...state, phase: 'error', inferError: action.message };

    case 'reset':
      // Keep the chosen language; drop everything else.
      return initialState(state.language);

    case 'chatSend':
      return {
        ...state,
        chat: {
          messages: [
            ...state.chat.messages,
            { role: 'user', content: action.content },
            { role: 'assistant', content: '' },
          ],
          streaming: true,
          error: null,
        },
      };

    case 'chatRetry':
      // Re-attempt after a failure: the last user turn is still present, so we
      // only add a fresh empty assistant bubble to stream into.
      return {
        ...state,
        chat: {
          messages: [...state.chat.messages, { role: 'assistant', content: '' }],
          streaming: true,
          error: null,
        },
      };

    case 'chatToken': {
      const messages = state.chat.messages.slice();
      const last = messages[messages.length - 1];
      if (last && last.role === 'assistant') {
        messages[messages.length - 1] = { ...last, content: last.content + action.text };
      }
      return { ...state, chat: { ...state.chat, messages } };
    }

    case 'chatDone': {
      // Drop a trailing assistant bubble that never received any token.
      const messages = state.chat.messages.slice();
      const last = messages[messages.length - 1];
      if (last && last.role === 'assistant' && last.content === '') messages.pop();
      return { ...state, chat: { ...state.chat, messages, streaming: false } };
    }

    case 'chatFailure': {
      const messages = state.chat.messages.slice();
      const last = messages[messages.length - 1];
      if (last && last.role === 'assistant' && last.content === '') messages.pop();
      return {
        ...state,
        chat: { messages, streaming: false, error: action.message },
      };
    }

    case 'setReport':
      return { ...state, report: action.report };

    default:
      return state;
  }
}

export function useTrialSession(defaultLanguage: TrialLanguage = 'vi') {
  const [state, dispatch] = useReducer(reducer, defaultLanguage, initialState);

  const actions = useMemo(
    () => ({
      setLanguage: (language: TrialLanguage) => dispatch({ type: 'setLanguage', language }),
      beginAnalyze: (image: TrialImage) => dispatch({ type: 'beginAnalyze', image }),
      retryAnalyze: () => dispatch({ type: 'retryAnalyze' }),
      inferSuccess: (result: ResultJson) => dispatch({ type: 'inferSuccess', result }),
      inferFailure: (message: string) => dispatch({ type: 'inferFailure', message }),
      reset: () => dispatch({ type: 'reset' }),
      chatSend: (content: string) => dispatch({ type: 'chatSend', content }),
      chatRetry: () => dispatch({ type: 'chatRetry' }),
      chatToken: (text: string) => dispatch({ type: 'chatToken', text }),
      chatDone: () => dispatch({ type: 'chatDone' }),
      chatFailure: (message: string) => dispatch({ type: 'chatFailure', message }),
      setReport: (report: TrialReportResponse) => dispatch({ type: 'setReport', report }),
    }),
    [],
  );

  return { state, actions };
}
