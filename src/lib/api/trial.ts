import api, { post } from '@/lib/api';
import { getAccessToken } from '@/lib/auth';
import type {
  ResultJson,
  TrialChatMessage,
  TrialFeedbackOut,
  TrialLanguage,
  TrialReportResponse,
} from '@/types/api';

// ── Ephemeral inference ───────────────────────────────────────────────────────
// The image is sent as multipart/form-data. The response is the ResultJson shape
// FLAT (top-level fields), which the backend dumps from its InferenceCompleteRequest
// model — so we can return it directly. Goes through the shared axios instance so
// it inherits Bearer-attach + 401 refresh.

export async function infer(file: File): Promise<ResultJson> {
  const form = new FormData();
  form.append('file', file);
  // The shared instance defaults Content-Type to application/json. Left alone,
  // axios's transformRequest would JSON-stringify the FormData instead of sending
  // multipart. Overriding to 'multipart/form-data' here makes axios pass the
  // FormData through; the browser adapter then replaces this with the real
  // multipart Content-Type INCLUDING the boundary.
  const { data } = await api.post<ResultJson>('/v1/trial/infer', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

// ── Report ────────────────────────────────────────────────────────────────────

export function report(
  resultJson: ResultJson,
  language: TrialLanguage,
): Promise<TrialReportResponse> {
  return post<TrialReportResponse>('/v1/trial/report', {
    result_json: resultJson,
    language,
  });
}

// ── Feedback ──────────────────────────────────────────────────────────────────

export function feedback(rating: number, comment: string | null): Promise<TrialFeedbackOut> {
  return post<TrialFeedbackOut>('/v1/trial/feedback', { rating, comment });
}

// ── Chat (SSE) ────────────────────────────────────────────────────────────────
// Axios buffers response bodies, so it can't stream SSE. We use fetch + a
// ReadableStream reader here (still inside the api layer, not a component) and
// attach the Bearer token manually since we bypass the axios interceptors.

export interface ChatStreamHandlers {
  onToken: (text: string) => void;
  onDone: () => void;
  onError: (message: string) => void;
  signal?: AbortSignal;
}

interface ChatStreamBody {
  result_json: ResultJson;
  history: TrialChatMessage[];
  message: string;
  language: TrialLanguage;
}

function parseSseEvent(raw: string): { event: string; data: string } {
  let event = 'message';
  const dataLines: string[] = [];
  for (const line of raw.split(/\r?\n/)) {
    if (line.startsWith('event:')) {
      event = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }
  return { event, data: dataLines.join('\n') };
}

function dispatchSseEvent(evt: { event: string; data: string }, handlers: ChatStreamHandlers): boolean {
  if (evt.event === 'token') {
    try {
      const text = (JSON.parse(evt.data) as { text?: string }).text;
      if (text) handlers.onToken(text);
    } catch {
      /* ignore malformed token frame */
    }
    return false;
  }
  if (evt.event === 'done') {
    handlers.onDone();
    return true;
  }
  if (evt.event === 'error') {
    let message = 'agent_error';
    try {
      message = (JSON.parse(evt.data) as { message?: string }).message ?? message;
    } catch {
      /* keep default */
    }
    handlers.onError(message);
    return true;
  }
  return false;
}

export async function streamChat(body: ChatStreamBody, handlers: ChatStreamHandlers): Promise<void> {
  const token = getAccessToken();
  const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? '';

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/v1/trial/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
      signal: handlers.signal,
    });
  } catch (err) {
    if (!handlers.signal?.aborted) handlers.onError(String(err));
    return;
  }

  if (!response.ok || !response.body) {
    handlers.onError(`HTTP ${response.status}`);
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finished = false;

  try {
    while (!finished) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let sep: number;
      while ((sep = buffer.indexOf('\n\n')) !== -1) {
        const rawEvent = buffer.slice(0, sep);
        buffer = buffer.slice(sep + 2);
        if (rawEvent.trim().length === 0) continue;
        finished = dispatchSseEvent(parseSseEvent(rawEvent), handlers);
        if (finished) break;
      }
    }
    // Stream closed without an explicit `done` event → treat as completion.
    if (!finished) handlers.onDone();
  } catch (err) {
    if (!handlers.signal?.aborted) handlers.onError(String(err));
  }
}
