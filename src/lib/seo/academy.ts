/**
 * Per-module metadata for /academy/module-N. The module pages are client components, so each
 * route gets a small server layout that exports this: its own title, description and canonical
 * instead of inheriting the Academy landing page's.
 */
import type { Metadata } from 'next';
import { getModuleById, modules } from '@/lib/academy/content/modules';

const SITE_URL = 'https://prompt-temple.com';

export const academyModuleUrl = (moduleId: string) => `${SITE_URL}/academy/${moduleId}`;

export const academyModuleIds = (): string[] => modules.map((m) => m.id);

export function academyModuleMetadata(moduleId: string): Metadata {
  const mod = getModuleById(moduleId);
  const url = academyModuleUrl(moduleId);
  if (!mod) return { alternates: { canonical: url } };
  const title = `${mod.title} — Prompt Engineering Academy`;
  return {
    // The Academy layout sets a plain title, so the root `%s | Prompt Temple` template stops there.
    title: { absolute: `${title} | Prompt Temple` },
    description: mod.description,
    alternates: { canonical: url },
    openGraph: { title, description: mod.description, url, type: 'article', siteName: 'Prompt Temple' },
  };
}
