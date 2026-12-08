import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

// The feed's public categories. Links go to the filtered feed until the category hub pages exist.
const CATEGORIES: Array<{ slug: string; name: string }> = [
  { slug: 'coding-development', name: 'Coding & Development' },
  { slug: 'writing-content', name: 'Writing & Content' },
  { slug: 'marketing-sales', name: 'Marketing & Sales' },
  { slug: 'education-learning', name: 'Education & Learning' },
  { slug: 'business-strategy', name: 'Business & Strategy' },
  { slug: 'ai-system-prompts', name: 'AI System Prompts' },
  { slug: 'data-analytics', name: 'Data & Analytics' },
  { slug: 'research-analysis', name: 'Research & Analysis' },
  { slug: 'image-generation-art', name: 'Image Generation & Art' },
];

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-20 text-foreground">
      <div className="w-full max-w-xl text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">404</p>
        <h1 className="mt-2 text-3xl font-bold">This page is not here.</h1>
        <p className="mt-3 text-muted-foreground">
          The link may be old or mistyped. Search the prompt library, or pick a category below.
        </p>

        <form action="/discover" method="get" role="search" className="mt-6 flex gap-2">
          <label htmlFor="nf-search" className="sr-only">
            Search prompts
          </label>
          <input
            id="nf-search"
            name="search"
            type="search"
            required
            placeholder="Search prompts, for example: code review"
            className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
            Search
          </button>
        </form>

        <nav aria-label="Prompt categories" className="mt-8">
          <h2 className="text-sm font-semibold text-muted-foreground">Browse by category</h2>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/feed?category=${c.slug}`}
                  className="inline-block rounded-full border border-border px-3 py-1 text-sm hover:bg-accent"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <p className="mt-8 text-sm">
          <Link href="/" className="font-semibold text-primary underline-offset-4 hover:underline">
            Home
          </Link>
          <span className="mx-2 text-muted-foreground">·</span>
          <Link href="/feed" className="font-semibold text-primary underline-offset-4 hover:underline">
            Prompt feed
          </Link>
          <span className="mx-2 text-muted-foreground">·</span>
          <Link href="/academy" className="font-semibold text-primary underline-offset-4 hover:underline">
            Academy
          </Link>
        </p>
      </div>
    </main>
  );
}
