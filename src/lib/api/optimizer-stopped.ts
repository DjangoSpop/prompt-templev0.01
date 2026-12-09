/**
 * The signed-in optimizer endpoints answer HTTP 200 with `status: "capped" | "degraded"`
 * when the daily limit is used up or no AI model could answer. These helpers turn that
 * body into a message for the UI, or into an error for promise-based callers.
 */
export interface OptimizerStopped {
  status: 'capped' | 'degraded';
  reason: string;
  message: string;
  retry_after_seconds: number;
  fallback_links: { label: string; href: string }[];
}

function retryText(seconds: number): string {
  if (!seconds || seconds <= 0) return '';
  const hours = Math.round(seconds / 3600);
  if (hours >= 1) return ` Come back in ${hours} hour${hours === 1 ? '' : 's'}.`;
  const minutes = Math.max(1, Math.round(seconds / 60));
  return ` Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
}

/** Returns the stopped state when the body is a capped/degraded answer, else null. */
export function optimizerStopped(body: unknown): OptimizerStopped | null {
  const b = body as Record<string, any> | null;
  if (!b || (b.status !== 'capped' && b.status !== 'degraded')) return null;
  const retry = Number(b.retry_after_seconds) || 0;
  const base =
    typeof b.message === 'string' && b.message
      ? b.message
      : b.status === 'capped'
        ? 'Daily optimizer limit reached.'
        : 'The AI is resting. Try a ready-made prompt from the library.';
  return {
    status: b.status,
    reason: String(b.reason ?? 'unavailable'),
    message: base + (b.status === 'capped' ? retryText(retry) : ''),
    retry_after_seconds: retry,
    fallback_links: Array.isArray(b.fallback_links) ? b.fallback_links : [],
  };
}

/** Error thrown by promise-based optimizer calls; `stopped` tells callers no credits were used. */
export class OptimizerStoppedError extends Error {
  readonly code: 'OPTIMIZER_CAPPED' | 'OPTIMIZER_DEGRADED';
  constructor(readonly stopped: OptimizerStopped) {
    super(stopped.message);
    this.name = 'OptimizerStoppedError';
    this.code = stopped.status === 'capped' ? 'OPTIMIZER_CAPPED' : 'OPTIMIZER_DEGRADED';
  }
}

export function throwIfOptimizerStopped(body: unknown): void {
  const stopped = optimizerStopped(body);
  if (stopped) throw new OptimizerStoppedError(stopped);
}
