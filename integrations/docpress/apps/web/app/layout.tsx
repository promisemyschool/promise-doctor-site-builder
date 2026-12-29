import type { Viewport } from 'next';
import { THEME_SCRIPT } from '../lib/theme-script';
import './globals.css';
import { CrmSession } from '../components/crm-session';

export const metadata = { title: 'DocPress', description: 'Consultation and prescription workspace', robots: { index: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body><CrmSession />{children}</body>
    </html>
  );
}
