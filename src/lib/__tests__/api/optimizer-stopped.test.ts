import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import {
  OptimizerStoppedError,
  optimizerStopped,
  throwIfOptimizerStopped,
} from '@/lib/api/optimizer-stopped';

describe('optimizerStopped', () => {
  it('returns null for a normal optimizer answer', () => {
    expect(optimizerStopped({ optimized: 'better prompt', status: 'ok' })).toBeNull();
    expect(optimizerStopped({ optimized: 'better prompt' })).toBeNull();
    expect(optimizerStopped(null)).toBeNull();
  });

  it('reads a capped answer and says when to come back', () => {
    const stopped = optimizerStopped({
      status: 'capped',
      reason: 'daily_limit_reached',
      message: 'You have used your 10 optimizer runs for today.',
      retry_after_seconds: 5 * 3600,
      fallback_links: [{ label: 'See Pro plans', href: '/pricing' }],
    });
    expect(stopped?.status).toBe('capped');
    expect(stopped?.message).toBe('You have used your 10 optimizer runs for today. Come back in 5 hours.');
    expect(stopped?.fallback_links[0].href).toBe('/pricing');
  });

  it('reads a degraded answer and fills in missing fields', () => {
    const stopped = optimizerStopped({ status: 'degraded' });
    expect(stopped?.status).toBe('degraded');
    expect(stopped?.reason).toBe('unavailable');
    expect(stopped?.message).toContain('The AI is resting');
    expect(stopped?.fallback_links).toEqual([]);
  });

  it('throws an error that marks the run as not charged', () => {
    expect(() => throwIfOptimizerStopped({ optimized: 'x' })).not.toThrow();
    try {
      throwIfOptimizerStopped({ status: 'capped', message: 'Limit reached.', retry_after_seconds: 0 });
      throw new Error('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(OptimizerStoppedError);
      expect((err as OptimizerStoppedError).code).toBe('OPTIMIZER_CAPPED');
      expect((err as OptimizerStoppedError).stopped.status).toBe('capped');
    }
  });
});

describe('the client never chooses the model', () => {
  const retired = ['deepseek-' + 'chat', 'deepseek-' + 'reasoner'];

  function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return sourceFiles(path);
      return /\.(ts|tsx)$/.test(name) ? [path] : [];
    });
  }

  it('has no retired model name in src/', () => {
    const hits = sourceFiles(join(process.cwd(), 'src')).filter((file) => {
      const text = readFileSync(file, 'utf8');
      return retired.some((name) => text.includes(name));
    });
    expect(hits).toEqual([]);
  });

  it('sends no model field from the optimizer and chat request builders', () => {
    for (const file of ['src/lib/api/ai.ts', 'src/lib/services/sse-chat.ts', 'src/lib/services/native-websocket-chat.ts', 'src/lib/tryme/sseClient.ts']) {
      const text = readFileSync(join(process.cwd(), file), 'utf8');
      expect(text, file).not.toMatch(/^\s*model:\s*(request|options|config|this\.config)\b/m);
    }
  });
});
