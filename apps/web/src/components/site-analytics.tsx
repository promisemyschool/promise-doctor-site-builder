'use client';

import { useEffect } from 'react';
import { getApiBaseUrl } from '@/lib/api-base';

export function SiteAnalytics({
  websiteId,
  measurementId,
}: {
  websiteId: string;
  measurementId?: string | null;
}) {
  useEffect(() => {
    void fetch(`${getApiBaseUrl()}/public/sites/${websiteId}/view`, {
      method: 'POST',
    }).catch(() => undefined);
  }, [websiteId]);

  useEffect(() => {
    if (!measurementId) return;
    const scriptId = 'ds-ga-src';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
      document.head.appendChild(script);
    }
    const w = window as Window & {
      dataLayer?: unknown[];
      gtag?: (...args: unknown[]) => void;
    };
    w.dataLayer = w.dataLayer || [];
    w.gtag = function gtag(...args: unknown[]) {
      w.dataLayer?.push(args);
    };
    w.gtag('js', new Date());
    w.gtag('config', measurementId);
  }, [measurementId]);

  return null;
}
