import type { Metadata } from 'next';
import { HubIndexView } from '@/components/seo/HubViews';
import { SITE_URL } from '@/lib/feed/server';
import { HUBS, hubUrl } from '@/lib/seo/hubs';
import { fetchHubCounts } from '@/lib/seo/hubs.server';

const TITLE = 'AI prompts by category';
const DESCRIPTION =
  'Ready-to-copy AI prompts for ChatGPT, Claude and Gemini, grouped by category: coding, marketing, writing, business, data, research and more.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/prompts` },
  openGraph: { title: TITLE, description: DESCRIPTION, url: `${SITE_URL}/prompts`, type: 'website', siteName: 'Prompt Temple' },
};

export const revalidate = 3600;

export default async function PromptsIndexPage() {
  const counts = await fetchHubCounts();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: TITLE,
    itemListElement: HUBS.map((hub, i) => ({ '@type': 'ListItem', position: i + 1, name: hub.name, url: hubUrl(hub.slug) })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <HubIndexView counts={counts} />
    </>
  );
}
