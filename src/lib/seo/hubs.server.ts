/** Server-side fetches for the hub pages, from the backend's SEO endpoints (Sprint 12 B3). */
import { serverApiHeaders } from '@/lib/feed/server';
import { HUB_PAGE_SIZE, type HubPageData } from './hubs';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.prompt-temple.com';
const REVALIDATE = 3600;

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v2/feed/seo/${path}`, {
      headers: serverApiHeaders(),
      next: { revalidate: REVALIDATE },
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export function fetchHubPage(slug: string, page = 1, pageSize = HUB_PAGE_SIZE): Promise<HubPageData | null> {
  return getJson<HubPageData>(`prompts/?category=${encodeURIComponent(slug)}&page=${page}&page_size=${pageSize}`);
}

/** category slug → number of indexable prompts. Empty when the API is unreachable. */
export async function fetchHubCounts(): Promise<Record<string, number>> {
  const data = await getJson<{ results?: Array<{ slug: string; indexable_count: number }> }>('categories/');
  const out: Record<string, number> = {};
  for (const row of data?.results ?? []) out[row.slug] = row.indexable_count;
  return out;
}
