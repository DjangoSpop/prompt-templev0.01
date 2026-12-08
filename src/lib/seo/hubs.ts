/**
 * Category hub pages (`/prompts/<category>`). A hub lists the indexable prompts of one feed
 * category, best first. Names and intro copy live here and are safe to import anywhere;
 * the server-side fetches are in hubs.server.ts.
 */
const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://prompt-temple.com').replace(/\/$/, '');
export const HUB_PAGE_SIZE = 48;

export interface Hub {
  slug: string;
  name: string;
  /** Used in the title and h1: "<heading> prompts". */
  heading: string;
  intro: string;
}

export const HUBS: Hub[] = [
  {
    slug: 'coding-development',
    name: 'Coding & Development',
    heading: 'Coding and development',
    intro:
      'Prompts for writing, reviewing and debugging code: code review checklists, refactoring plans, test writing, system design and agent rules for editors such as Cursor and Copilot. Each one is ready to copy into ChatGPT, Claude or Gemini.',
  },
  {
    slug: 'ai-system-prompts',
    name: 'AI System Prompts',
    heading: 'AI system',
    intro:
      'System prompts that set the role, rules and output format of an assistant or agent. Use them as the first message of a custom GPT, a Claude project or your own application, then adjust the rules to your case.',
  },
  {
    slug: 'business-strategy',
    name: 'Business & Strategy',
    heading: 'Business and strategy',
    intro:
      'Prompts for product and business work: requirement documents, roadmaps, market and competitor analysis, pricing, OKRs and stakeholder updates. They ask the model for a structured document you can edit, not a loose answer.',
  },
  {
    slug: 'marketing-sales',
    name: 'Marketing & Sales',
    heading: 'Marketing and sales',
    intro:
      'Prompts for campaigns, landing page copy, email sequences, SEO briefs, ad variants, A/B test plans and sales outreach. Fill in your product and audience and the prompt does the structuring.',
  },
  {
    slug: 'writing-content',
    name: 'Writing & Content',
    heading: 'Writing and content',
    intro:
      'Prompts for articles, newsletters, social posts, scripts, editing and tone changes. They set the reader, the length and the voice so the first draft needs less rewriting.',
  },
  {
    slug: 'data-analytics',
    name: 'Data & Analytics',
    heading: 'Data and analytics',
    intro:
      'Prompts for SQL, spreadsheets, dashboards, metric definitions, experiment analysis and explaining results to people who do not work with data every day.',
  },
  {
    slug: 'research-analysis',
    name: 'Research & Analysis',
    heading: 'Research and analysis',
    intro:
      'Prompts for literature reviews, source comparison, summarising long documents, interview synthesis and structured reports with the reasoning shown.',
  },
  {
    slug: 'education-learning',
    name: 'Education & Learning',
    heading: 'Education and learning',
    intro:
      'Prompts for lesson plans, study guides, quizzes, explanations at a chosen level and tutoring conversations that check understanding step by step.',
  },
  {
    slug: 'image-generation-art',
    name: 'Image Generation & Art',
    heading: 'Image generation and art',
    intro:
      'Prompts for image models: subject, style, lighting, composition and negative prompts written so the result is repeatable.',
  },
];

export const getHub = (slug: string): Hub | undefined => HUBS.find((h) => h.slug === slug);
export const hubPath = (slug: string, page = 1) => (page > 1 ? `/prompts/${slug}?page=${page}` : `/prompts/${slug}`);
export const hubUrl = (slug: string, page = 1) => `${SITE_URL}${hubPath(slug, page)}`;
export const promptPath = (slug: string) => `/prompts/${slug.split('/').map(encodeURIComponent).join('/')}`;

export interface HubItem {
  slug: string;
  title: string;
  category: string;
  subcategory: string;
  tldr: string | null;
  preview: string;
  word_count: number;
}

export interface HubPageData {
  count: number;
  page: number;
  pages: number;
  results: HubItem[];
}
