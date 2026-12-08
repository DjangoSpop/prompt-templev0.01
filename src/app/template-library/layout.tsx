import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Template Library',
  description: 'Browse, search and copy prompt templates for ChatGPT, Claude and Gemini.',
  alternates: { canonical: 'https://prompt-temple.com/template-library' },
};

export default function TemplateLibraryLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
