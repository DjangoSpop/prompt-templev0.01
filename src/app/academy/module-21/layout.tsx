import type { ReactNode } from 'react';
import { academyModuleMetadata } from '@/lib/seo/academy';

export const metadata = academyModuleMetadata('module-21');

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
