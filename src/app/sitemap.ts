import type { MetadataRoute } from 'next';
import { academyModuleIds, academyModuleUrl } from '@/lib/seo/academy';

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

  return [...staticPages, ...academyPages, ...(await promptPages(baseUrl))];
}

/**
 * Prompt pages (`/prompts/<category>/<sub>/<title>-<id8>`) are the canonical, server-rendered
 * template pages. Until the backend exposes an indexable list, the sitemap carries the curated
 * SOTA collection only: every item is licensed for redistribution and editor-picked.
 * `/templates/<uuid>` is not listed: it redirects to the prompt page.
 */
const PROMPT_SITEMAP_COLLECTION = 'sota';
const PROMPT_SITEMAP_MAX_PAGES = 10; // 50 per page

async function promptPages(baseUrl: string): Promise<MetadataRoute.Sitemap> {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.prompt-temple.com';
  const out: MetadataRoute.Sitemap = [];
  const seen = new Set<string>();
  let cursor: string | null = null;
  try {
    for (let page = 0; page < PROMPT_SITEMAP_MAX_PAGES; page++) {
      const qs = new URLSearchParams({ limit: '50' });
      if (cursor) qs.set('cursor', cursor);
      const res = await fetch(`${apiBase}/api/v2/feed/collections/${PROMPT_SITEMAP_COLLECTION}/?${qs}`, {
        headers: { Accept: 'application/json' },
        next: { revalidate: 86400 },
      });
      if (!res.ok) break;
      const data: { results?: Array<{ slug?: string; updated_at?: string | null }>; next_cursor?: string | null } =
        await res.json();
      for (const item of data.results ?? []) {
        if (!item.slug || seen.has(item.slug)) continue;
        seen.add(item.slug);
        out.push({
          url: `${baseUrl}/prompts/${item.slug.split('/').map(encodeURIComponent).join('/')}`,
          lastModified: item.updated_at ? new Date(item.updated_at) : undefined,
          changeFrequency: 'weekly',
          priority: 0.7,
        });
      }
      cursor = data.next_cursor ?? null;
      if (!cursor) break;
    }
  } catch (error) {
    console.warn('Failed to fetch prompt pages for sitemap:', error);
  }
  return out;
}
