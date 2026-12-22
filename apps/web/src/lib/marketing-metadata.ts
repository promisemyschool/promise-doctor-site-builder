import type { Metadata } from 'next';

/**
 * Lets search engines list a public marketing page (the root layout blocks them by default).
 * The platform answers on several hosts, so each page names the main one as canonical.
 */
export const MARKETING_METADATA: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_PLATFORM_URL || 'https://doctorpages.site'),
  alternates: { canonical: './' },
  robots: { index: true, follow: true },
};
