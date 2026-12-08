import Link from 'next/link';
import { HUBS, hubPath, promptPath, type Hub, type HubItem, type HubPageData } from '@/lib/seo/hubs';

/** Server components for `/prompts` and `/prompts/<category>`: plain HTML, no client JavaScript. */

function PromptLinkCard({ item }: { item: HubItem }) {
  const summary = item.tldr || item.preview;
  return (
    <li className="rounded-lg border border-border bg-card p-4">
      <h3 className="text-base font-semibold leading-snug">
        <Link href={promptPath(item.slug)} className="hover:underline">
          {item.title}
        </Link>
      </h3>
      {summary && <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{summary}</p>}
      <p className="mt-2 text-xs text-muted-foreground">
        {item.subcategory ? `${item.subcategory.replace(/-/g, ' ')} · ` : ''}
        {item.word_count} words
      </p>
    </li>
  );
}

function SiblingHubs({ current }: { current?: string }) {
  return (
    <nav aria-label="Prompt categories" className="mt-10 border-t border-border pt-6">
      <h2 className="text-lg font-semibold">More prompt categories</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {HUBS.filter((h) => h.slug !== current).map((h) => (
          <li key={h.slug}>
            <Link href={hubPath(h.slug)} className="inline-block rounded-full border border-border px-3 py-1 text-sm hover:bg-accent">
              {h.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function HubPageView({ hub, data }: { hub: Hub; data: HubPageData | null }) {
  const page = data?.page ?? 1;
  const pages = data?.pages ?? 1;
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span className="mx-1">/</span>
        <Link href="/prompts" className="hover:text-foreground">Prompts</Link>
        <span className="mx-1">/</span>
        <span className="text-foreground">{hub.name}</span>
      </nav>
      <h1 className="text-3xl font-bold tracking-tight">
        {hub.heading} prompts{page > 1 ? `, page ${page}` : ''}
      </h1>
      <p className="mt-3 max-w-3xl text-muted-foreground">{hub.intro}</p>
      {data && (
        <p className="mt-2 text-sm text-muted-foreground">
          {data.count} prompts, each licensed for reuse and checked for duplicates.
        </p>
      )}

      {data?.results.length ? (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {data.results.map((item) => (
            <PromptLinkCard key={item.slug} item={item} />
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-muted-foreground">
          The list could not be loaded right now. <Link href={`/feed?category=${hub.slug}`} className="underline">Open this category in the feed</Link>.
        </p>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex flex-wrap items-center gap-2 text-sm">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) =>
            n === page ? (
              <span key={n} aria-current="page" className="rounded-md bg-primary px-3 py-1 font-semibold text-primary-foreground">
                {n}
              </span>
            ) : (
              <Link key={n} href={hubPath(hub.slug, n)} className="rounded-md border border-border px-3 py-1 hover:bg-accent">
                {n}
              </Link>
            )
          )}
        </nav>
      )}

      <SiblingHubs current={hub.slug} />
    </div>
  );
}

export function HubIndexView({ counts }: { counts: Record<string, number> }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span className="mx-1">/</span>
        <span className="text-foreground">Prompts</span>
      </nav>
      <h1 className="text-3xl font-bold tracking-tight">AI prompts by category</h1>
      <p className="mt-3 max-w-3xl text-muted-foreground">
        Ready-to-copy prompts for ChatGPT, Claude and Gemini, grouped by the work they help with. Every prompt on
        these pages comes from an openly licensed source, with its author and license shown on the page.
      </p>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {HUBS.map((hub) => (
          <li key={hub.slug} className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-lg font-semibold">
              <Link href={hubPath(hub.slug)} className="hover:underline">
                {hub.name}
              </Link>
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{hub.intro}</p>
            {counts[hub.slug] ? <p className="mt-2 text-xs text-muted-foreground">{counts[hub.slug]} prompts</p> : null}
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-muted-foreground">
        Looking for what is new or trending? <Link href="/feed" className="underline">Open the prompt feed</Link>.
      </p>
    </div>
  );
}
