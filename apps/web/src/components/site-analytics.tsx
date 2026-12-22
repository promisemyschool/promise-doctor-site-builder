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
    let unique = true;
    try {
      const key = `ds-visit:${websiteId}`;
      const today = new Date().toISOString().slice(0, 10);
      unique = window.localStorage.getItem(key) !== today;
      window.localStorage.setItem(key, today);
    } catch {
      // storage blocked: count as a new visitor
    }
    void fetch(`${getApiBaseUrl()}/public/sites/${websiteId}/view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        unique,
        referrer: document.referrer.slice(0, 1000) || undefined,
        host: window.location.hostname,
      }),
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
