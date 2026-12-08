import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { PromptPageView } from '@/components/feed/PromptPageView';
import { categorySlug } from '@/lib/feed/types';
import { fetchPromptForPage, SITE_URL } from '@/lib/feed/server';
import { HubPageView } from '@/components/seo/HubViews';
import { getHub, hubUrl, promptPath } from '@/lib/seo/hubs';
import { fetchHubPage } from '@/lib/seo/hubs.server';

/**
 * F3 — prompt page. Feed slugs are `<category>/<subcategory|prompt>/<title>-<id8>`,
 * hence the catch-all. `?view=` / `?from=` variants are canonical to the bare URL.
 */
type Params = Promise<{ slug: string[] }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** A single segment that names a category is its hub page: `/prompts/<category>?page=N`. */
function hubFor(parts: string[]) {
  return parts.length === 1 ? getHub(decodeURIComponent(parts[0])) : undefined;
}

function pageNumber(sp: Record<string, string | string[] | undefined>): number {
  const raw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const n = Number.parseInt(raw ?? '1', 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function joinSlug(parts: string[]): string {
  return parts.map((p) => decodeURIComponent(p)).join('/');
}

export async function generateMetadata({ params, searchParams }: { params: Params; searchParams: SearchParams }): Promise<Metadata> {
  const parts = (await params).slug;
  const hub = hubFor(parts);
  if (hub) {
    const page = pageNumber(await searchParams);
    const title = `${hub.heading} prompts${page > 1 ? `, page ${page}` : ''}`;
    return {
      title,
      description: hub.intro.slice(0, 300),
      alternates: { canonical: hubUrl(hub.slug, page) },
      openGraph: { title, description: hub.intro, url: hubUrl(hub.slug, page), siteName: 'Prompt Temple', type: 'website' },
    };
  }
  const slug = joinSlug(parts);
  const res = await fetchPromptForPage(slug);
  if (!res.ok) return { title: 'Prompt — Prompt Temple', robots: { index: false, follow: true } };
  const p = res.data;
  const description = (p.tldr || p.preview || `A ${p.category} prompt on Prompt Temple.`).slice(0, 300);
  const url = `${SITE_URL}/prompts/${p.slug}`;
  return {
    title: `${p.title} — Prompt Temple`,
    description,
    alternates: { canonical: url },
    // Only the scored, de-duplicated set is offered to search engines; the rest stay readable.
    robots: p.is_indexable === false ? { index: false, follow: true } : undefined,
    openGraph: { title: p.title, description, url, siteName: 'PromptTemple', type: 'article' },
    twitter: { card: 'summary', title: p.title, description },
  };
}

export default async function PromptPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const parts = (await params).slug;
  const hub = hubFor(parts);
  if (hub) {
    const page = pageNumber(await searchParams);
    const data = await fetchHubPage(hub.slug, page);
    if (data && page > Math.max(1, data.pages)) notFound();
    const hubJsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
            { '@type': 'ListItem', position: 2, name: 'Prompts', item: `${SITE_URL}/prompts` },
            { '@type': 'ListItem', position: 3, name: hub.name, item: hubUrl(hub.slug) },
          ],
        },
        {
          '@type': 'ItemList',
          name: `${hub.heading} prompts`,
          numberOfItems: data?.count ?? 0,
          itemListElement: (data?.results ?? []).map((item, i) => ({
            '@type': 'ListItem',
            position: (page - 1) * (data?.results.length ?? 0) + i + 1,
            name: item.title,
            url: `${SITE_URL}${promptPath(item.slug)}`,
          })),
        },
      ],
    };
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(hubJsonLd).replace(/</g, '\\u003c') }} />
        <HubPageView hub={hub} data={data} />
      </>
    );
  }
  const slug = joinSlug(parts);
  const res = await fetchPromptForPage(slug);
  if (!res.ok && res.status === 404) notFound();
  const prompt = res.ok ? res.data : undefined;

  const jsonLd = prompt && {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        name: prompt.title,
        description: prompt.tldr || prompt.preview,
        url: `${SITE_URL}/prompts/${prompt.slug}`,
        inLanguage: prompt.language,
        genre: prompt.category,
        dateCreated: prompt.created_at || undefined,
        dateModified: prompt.updated_at || undefined,
        license: prompt.attribution.license || undefined,
        author: prompt.attribution.author ? { '@type': 'Person', name: prompt.attribution.author } : undefined,
        isBasedOn: prompt.attribution.url || undefined,
        wordCount: prompt.word_count,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Prompts', item: `${SITE_URL}/prompts` },
          {
            '@type': 'ListItem',
            position: 2,
            name: prompt.category,
            item: getHub(categorySlug(prompt)) ? hubUrl(categorySlug(prompt)) : `${SITE_URL}/feed?category=${categorySlug(prompt)}`,
          },
          { '@type': 'ListItem', position: 3, name: prompt.title, item: `${SITE_URL}/prompts/${prompt.slug}` },
        ],
      },
    ],
  };

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          // `<` escaped so prompt text can never close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
      <Suspense fallback={<div className="mx-auto max-w-5xl px-4 py-8 text-sm text-muted-foreground">Loading prompt…</div>}>
        <PromptPageView slug={slug} initial={prompt} />
      </Suspense>
    </>
  );
}
