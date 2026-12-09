/**
 * Sprint S0 — the homepage Try Me optimizer, logged out, against a mocked guest endpoint.
 *
 * Checks the three states the backend contract defines (ok / capped / degraded), that the
 * browser calls the API host directly, and that the request names no model.
 *   npx playwright test e2e/try-me-states.spec.ts --project=desktop
 */
import { expect, test, type Page, type Route } from '@playwright/test';

const GUEST_PATH = '**/api/v2/ai/optimization/guest/';

const OK = {
  status: 'ok',
  reason: null,
  retry_after_seconds: 0,
  fallback_links: [],
  score_before: 31,
  score_after: 88,
  optimized_prompt: 'You are a senior editor. Rewrite [text] for [audience] as a numbered list.',
  improvements: ['Added a role.', 'Added an output format.', 'Asked for the audience.'],
  runs_remaining: 2,
  daily_limit: 3,
};

const CAPPED = {
  status: 'capped',
  reason: 'daily_limit_reached',
  message: 'You have used your free runs for today.',
  retry_after_seconds: 5 * 3600,
  fallback_links: [
    { label: 'Create a free account', href: '/auth/register' },
    { label: 'Browse ready-made prompts', href: '/prompts' },
    { label: 'See the prompt feed', href: '/feed' },
  ],
  runs_remaining: 0,
  daily_limit: 3,
};

const DEGRADED = {
  status: 'degraded',
  reason: 'all_models_failed',
  message: 'The AI is resting. Here are ready-made prompts you can use now.',
  retry_after_seconds: 60,
  fallback_links: [
    { label: 'Browse ready-made prompts', href: '/prompts' },
    { label: 'See the prompt feed', href: '/feed' },
  ],
  runs_remaining: 3,
  daily_limit: 3,
};

type Sent = { url: string; body: Record<string, unknown>; authorization: string | null };

async function mockGuest(page: Page, reply: object, httpStatus = 200): Promise<Sent[]> {
  const sent: Sent[] = [];
  await page.route(GUEST_PATH, async (route: Route) => {
    const request = route.request();
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders(request.headers()['origin']) });
      return;
    }
    sent.push({
      url: request.url(),
      body: request.postDataJSON() ?? {},
      authorization: request.headers()['authorization'] ?? null,
    });
    await route.fulfill({
      status: httpStatus,
      contentType: 'application/json',
      headers: corsHeaders(request.headers()['origin']),
      body: JSON.stringify(reply),
    });
  });
  return sent;
}

function corsHeaders(origin?: string) {
  return {
    'access-control-allow-origin': origin || 'http://localhost:3000',
    'access-control-allow-credentials': 'true',
    'access-control-allow-headers': 'content-type, accept',
    'access-control-allow-methods': 'POST, OPTIONS',
  };
}

async function runTryMe(page: Page, prompt = 'write a blog post') {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try Me' }).first().click();
  const box = page.getByPlaceholder('Enter your prompt to optimize...');
  await box.fill(prompt);
  await box.press('Enter');
}

test.describe('Try Me optimizer, logged out', () => {
  test('ok: shows the rewrite and the score, and sends only the prompt', async ({ page }) => {
    const sent = await mockGuest(page, OK);
    await runTryMe(page);

    await expect(page.getByText('You are a senior editor.').first()).toBeVisible();
    await expect(page.getByTestId('tryme-scores')).toHaveText(/31\s*→\s*88/);
    await expect(page.getByTestId('tryme-capped')).toHaveCount(0);
    await expect(page.getByTestId('tryme-degraded')).toHaveCount(0);

    expect(sent).toHaveLength(1);
    expect(Object.keys(sent[0].body)).toEqual(['prompt']);       // no model, temperature or max_tokens
    expect(sent[0].body.prompt).toBe('write a blog post');
    expect(sent[0].authorization).toBeNull();                    // a public route: no token attached
    expect(new URL(sent[0].url).pathname).toBe('/api/v2/ai/optimization/guest/');
    expect(new URL(sent[0].url).origin).not.toBe(new URL(page.url()).origin);   // straight to the API, not a Next route
  });

  test('capped: says the daily limit is reached, when to come back, and where to go', async ({ page }) => {
    await mockGuest(page, CAPPED);
    await runTryMe(page);

    const card = page.getByTestId('tryme-capped');
    await expect(card).toBeVisible();
    await expect(card).toContainText('Daily free limit reached');
    await expect(card).toContainText('in 5 hours');
    await expect(card.getByRole('link', { name: 'Create a free account' })).toHaveAttribute('href', '/auth/register');
    await expect(card.getByRole('link', { name: 'Browse ready-made prompts' })).toHaveAttribute('href', '/prompts');
    await expect(page.getByText(/there was an error/i)).toHaveCount(0);
  });

  test('degraded: says the AI is resting and links to the library', async ({ page }) => {
    await mockGuest(page, DEGRADED);
    await runTryMe(page);

    const card = page.getByTestId('tryme-degraded');
    await expect(card).toBeVisible();
    await expect(card).toContainText('AI is resting');
    await expect(card.getByRole('link', { name: 'Browse ready-made prompts' })).toHaveAttribute('href', '/prompts');
    await expect(page.getByText(/there was an error|HTTP \d{3}/i)).toHaveCount(0);
  });

  test('endpoint switched off or unreachable: still the resting state, never a raw error', async ({ page }) => {
    await mockGuest(page, { detail: 'Not found.' }, 404);
    await runTryMe(page);

    await expect(page.getByTestId('tryme-degraded')).toBeVisible();
    await expect(page.getByText(/HTTP \d{3}|Not found/i)).toHaveCount(0);
  });
});
