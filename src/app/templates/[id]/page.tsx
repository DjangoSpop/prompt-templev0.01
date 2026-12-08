import type { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';
import TemplateDetailView from '@/components/TemplateDetailView';
import { fetchPromptForPage } from '@/lib/feed/server';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.prompt-temple.com';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://prompt-temple.com').replace(/\/$/, '');

export async function generateMetadata(
  { params }: { params: Promise<{ id: string }> }
): Promise<Metadata> {
  const { id } = await params;
  try {
    const res = await fetch(`${API_BASE}/api/v2/templates/${id}/`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error('not found');
    const t = await res.json();

    const title = t.title || 'Prompt Template';
    const description = t.description || `A ${t.category?.name ?? ''} prompt template on PromptTemple.`;
    const fieldCount = t.fields?.length ?? t.variable_count ?? 0;
    const category = t.category?.name ?? (typeof t.category === 'string' ? t.category : 'Template');
    const ogImage = `${SITE_URL}/api/og/share/template?title=${encodeURIComponent(title)}&category=${encodeURIComponent(category)}&fields=${fieldCount}`;

    return {
      title: `${title} — Prompt Temple`,
      description,
      // Public library templates redirect to /prompts/<slug> (below). What still renders here is a
      // private or held template: its own canonical, kept out of the index.
      alternates: { canonical: `${SITE_URL}/templates/${id}` },
      robots: { index: false, follow: true },
      openGraph: {
        title,
        description,
        type: 'website',
        siteName: 'PromptTemple',
        url: `${SITE_URL}/templates/${id}`,
        images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [ogImage],
      },
    };
  } catch {
    return {
      title: 'Prompt Template — PromptTemple',
      description: 'Explore and use this prompt template on PromptTemple.',
      alternates: { canonical: `${SITE_URL}/templates/${id}` },
      robots: { index: false, follow: true },
      openGraph: {
        title: 'Prompt Template — PromptTemple',
        description: 'Explore and use this prompt template on PromptTemple.',
        type: 'website',
        siteName: 'PromptTemple',
        images: [{ url: `${SITE_URL}/api/og/share`, width: 1200, height: 630 }],
      },
      twitter: {
        card: 'summary_large_image',
        title: 'Prompt Template — PromptTemple',
      },
    };
  }
}

export default async function TemplateDetailPage(
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!id || id === 'undefined') return null;

  // The prompt page is the canonical URL for every public library template; the feed API
  // resolves a template UUID to its slug. Next sends a 308 (permanent, same as 301 for search).
  if (UUID_RE.test(id)) {
    const prompt = await fetchPromptForPage(id);
    if (prompt.ok && prompt.data.slug) {
      permanentRedirect(`/prompts/${prompt.data.slug.split('/').map(encodeURIComponent).join('/')}`);
    }
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://prompt-temple.com' },
      { '@type': 'ListItem', position: 2, name: 'Templates', item: 'https://prompt-temple.com/templates' },
      { '@type': 'ListItem', position: 3, name: 'Template', item: `https://prompt-temple.com/templates/${id}` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <TemplateDetailView templateId={id} />
    </>
  );
}
