/**
 * Guest optimizer client (Sprint S0).
 *
 * Calls the Django API directly: POST /api/v2/ai/optimization/guest/ with `{ prompt }` only.
 * The server picks the model; nothing here names one. The response is JSON with
 * `status: "ok" | "capped" | "degraded"` and the handlers below are called from it.
 *
 * The file and export names are kept from the earlier streaming client so its callers
 * did not have to move.
 */

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.prompt-temple.com').replace(/\/$/, '');
export const GUEST_OPTIMIZE_URL = `${API_BASE}/api/v2/ai/optimization/guest/`;

export interface FallbackLink {
  label: string;
  href: string;
}

/** The optimizer could not run: the daily limit is used up, or the AI is unavailable. */
export interface StoppedState {
  status: 'capped' | 'degraded';
  reason: string;
  message: string;
  retry_after_seconds: number;
  fallback_links: FallbackLink[];
}

export interface OptimizeScores {
  before: number;
  after: number;
}

export interface SSEEventHandlers {
  onStart?: (data: { session_id: string }) => void;
  onToken?: (data: { token: string; is_final: boolean }) => void;
  onInsight?: (data: { items: Array<{ text: string; confidence: number }> }) => void;
  onSuggestions?: (data: { items: string[] }) => void;
  onResult?: (data: { before: string; after: string; scores?: OptimizeScores; runs_remaining?: number }) => void;
  onComplete?: (data: { usage: { input_tokens: number; output_tokens: number } }) => void;
  onStopped?: (data: StoppedState) => void;
  onError?: (data: { code: number; message: string }) => void;
}

export interface OptimizeRequest {
  prompt: string;
  guest_session_id?: string;
}

const LIBRARY_LINKS: FallbackLink[] = [
  { label: 'Browse ready-made prompts', href: '/prompts' },
  { label: 'See the prompt feed', href: '/feed' },
];

const RESTING: StoppedState = {
  status: 'degraded',
  reason: 'unreachable',
  message: 'The AI is resting. Here are ready-made prompts you can use now.',
  retry_after_seconds: 60,
  fallback_links: LIBRARY_LINKS,
};

function toStopped(body: any): StoppedState {
  return {
    status: body.status === 'capped' ? 'capped' : 'degraded',
    reason: String(body.reason || 'unavailable'),
    message: String(body.message || RESTING.message),
    retry_after_seconds: Number(body.retry_after_seconds) || 0,
    fallback_links: Array.isArray(body.fallback_links) && body.fallback_links.length ? body.fallback_links : LIBRARY_LINKS,
  };
}

/** "in 5 hours", "in 20 minutes" — for the daily-limit message. */
export function formatRetryAfter(seconds: number): string {
  if (!seconds || seconds <= 0) return 'later';
  const hours = Math.ceil(seconds / 3600);
  if (seconds >= 3600) return `in ${hours} hour${hours === 1 ? '' : 's'}`;
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return `in ${minutes} minute${minutes === 1 ? '' : 's'}`;
}

export class SSEClient {
  private controller: AbortController | null = null;

  async optimizePrompt(request: OptimizeRequest, handlers: SSEEventHandlers): Promise<void> {
    this.abort();
    this.controller = new AbortController();

    const stop = (state: StoppedState) => {
      if (handlers.onStopped) handlers.onStopped(state);
      else handlers.onError?.({ code: 200, message: state.message });
    };

    let response: Response;
    try {
      response = await fetch(GUEST_OPTIMIZE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'include', // the signed guest cookie that counts runs per visitor
        body: JSON.stringify({ prompt: request.prompt.slice(0, 2000) }),
        signal: this.controller.signal,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      stop(RESTING);
      return;
    }

    let body: any = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    if (response.status === 400 && body?.message) {
      handlers.onError?.({ code: 400, message: String(body.message) });
      return;
    }
    if (!body || typeof body.status !== 'string') {
      stop(RESTING); // the endpoint is switched off, or something in between answered
      return;
    }
    if (body.status !== 'ok') {
      stop(toStopped(body));
      return;
    }

    const after = String(body.optimized_prompt || '');
    handlers.onStart?.({ session_id: request.guest_session_id || '' });
    handlers.onToken?.({ token: after, is_final: true });
    if (Array.isArray(body.improvements) && body.improvements.length) {
      handlers.onSuggestions?.({ items: body.improvements.map(String) });
    }
    handlers.onResult?.({
      before: request.prompt,
      after,
      scores: { before: Number(body.score_before) || 0, after: Number(body.score_after) || 0 },
      runs_remaining: typeof body.runs_remaining === 'number' ? body.runs_remaining : undefined,
    });
    handlers.onComplete?.({ usage: { input_tokens: 0, output_tokens: 0 } });
  }

  abort() {
    if (this.controller) {
      this.controller.abort();
      this.controller = null;
    }
  }
}

// Singleton instance
export const sseClient = new SSEClient();
