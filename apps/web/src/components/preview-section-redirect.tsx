'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { listWebsitesClient } from '@/lib/site-api';

export function PreviewSectionRedirect({
  hash,
}: {
  hash: 'profile' | 'services' | 'contact' | 'appointment';
}) {
  const searchParams = useSearchParams();
  const [message, setMessage] = useState('Opening this section…');

  useEffect(() => {
    let cancelled = false;
    const lang = searchParams.get('lang') === 'bn' ? 'bn' : 'en';
    listWebsitesClient()
      .then((websites) => {
        const websiteId = websites[0]?.id;
        if (!websiteId) {
          if (!cancelled) setMessage('No website is available to open this section.');
          return;
        }
        window.location.replace(
          `/preview/${websiteId}?lang=${lang}#${hash}`,
        );
      })
      .catch(() => {
        if (!cancelled) {
          window.location.replace(
            `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`,
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [hash, searchParams]);

  return (
    <main className="grid min-h-screen place-items-center p-8 text-center">
      <div>
        <p className="text-sm text-slate-600">{message}</p>
        <Link href="/dashboard/website" className="mt-4 inline-block text-teal-700">
          Back to website
        </Link>
      </div>
    </main>
  );
}
