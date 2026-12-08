import type { MetadataRoute } from 'next';
import { academyModuleIds, academyModuleUrl } from '@/lib/seo/academy';
import { serverApiHeaders } from '@/lib/feed/server';
import { HUBS, hubUrl } from '@/lib/seo/hubs';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://prompt-temple.com';

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    // Sprint 08 prompt feed
    {
      url: `${baseUrl}/feed`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/feed/c/sota`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/templates`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/playground`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/academy`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/blog/how-to-write-better-ai-prompts`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/blog/chatgpt-prompt-templates`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/blog/prompt-engineering-techniques`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/auth/register`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/privacy-policy/terms-of-service`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];

  const academyPages: MetadataRoute.Sitemap = academyModuleIds().map((id) => ({
    url: academyModuleUrl(id),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  const hubPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/prompts`, changeFrequency: 'weekly' as const, priority: 0.9 },
    ...HUBS.map((hub) => ({ url: hubUrl(hub.slug), changeFrequency: 'weekly' as const, priority: 0.8 })),
  ];

  return [...staticPages, ...hubPages, ...academyPages, ...(await promptPages(baseUrl))];
}

/**
 * Prompt pages (`/prompts/<category>/<sub>/<title>-<id8>`) are the canonical, server-rendered
 * template pages. The list is the backend's indexable set (`score_templates`: licensed, best of
 * each near-duplicate cluster, above the quality bar). If that endpoint is not deployed yet or
 * returns nothing, the curated SOTA collection stands in. `/templates/<uuid>` is never listed:
 * it redirects to the prompt page.
 */
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.prompt-temple.com';
const SITEMAP_MAX_PAGES = 10;
const FALLBACK_COLLECTION = 'sota';

type SlugRow = { slug?: string; updated_at?: string | null };

const encodeSlug = (slug: string) => slug.split('/').map(encodeURIComponent).join('/');

async function getJson<T>(path: string): Promise<T | null> {
  const res = await fetch(`${API_BASE}/api/v2/feed/${path}`, {
    headers: serverApiHeaders(),
    next: { revalidate: 86400 },
  });
  return res.ok ? ((await res.json()) as T) : null;
}

async function indexableRows(): Promise<SlugRow[]> {
  const rows: SlugRow[] = [];
  for (let page = 1; page <= SITEMAP_MAX_PAGES; page++) {
    const data = await getJson<{ pages?: number; prompts?: SlugRow[] }>(`seo/sitemap/?page=${page}`);
    if (!data?.prompts?.length) break;
    rows.push(...data.prompts);
    if (page >= (data.pages ?? 1)) break;
  }
  return rows;
}

async function collectionRows(): Promise<SlugRow[]> {
  const rows: SlugRow[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < SITEMAP_MAX_PAGES; page++) {
    const qs = new URLSearchParams({ limit: '50' });
    if (cursor) qs.set('cursor', cursor);
    const data: { results?: SlugRow[]; next_cursor?: string | null } | null = await getJson(
      `collections/${FALLBACK_COLLECTION}/?${qs}`
    );
    if (!data?.results?.length) break;
    rows.push(...data.results);
    cursor = data.next_cursor ?? null;
    if (!cursor) break;
  }
  return rows;
}

async function promptPages(baseUrl: string): Promise<MetadataRoute.Sitemap> {
  let rows: SlugRow[] = [];
  try {
    rows = await indexableRows();
    if (!rows.length) rows = await collectionRows();
  } catch (error) {
    console.warn('Failed to fetch prompt pages for sitemap:', error);
  }
  const seen = new Set<string>();
  const out: MetadataRoute.Sitemap = [];
  for (const row of rows) {
    if (!row.slug || seen.has(row.slug)) continue;
    seen.add(row.slug);
    out.push({
      url: `${baseUrl}/prompts/${encodeSlug(row.slug)}`,
      lastModified: row.updated_at ? new Date(row.updated_at) : undefined,
      changeFrequency: 'weekly',
      priority: 0.7,
    });
  }
  return out;
}
