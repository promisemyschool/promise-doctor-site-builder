'use client';

import { useEffect } from 'react';
import { crmOrigin, setToken } from '../lib/api';

export function CrmSession() {
  useEffect(() => {
    if (!crmOrigin || window.parent === window) return;
    function receive(event: MessageEvent) {
      if (event.origin === crmOrigin && event.source === window.parent
        && event.data?.type === 'doctorpages:launch' && typeof event.data.token === 'string') {
        setToken(event.data.token);
      }
    }
    window.addEventListener('message', receive);
    const timer = window.setInterval(
      () => window.parent.postMessage({ type: 'docpress:ready', refresh: true }, crmOrigin),
      10 * 60_000,
    );
    return () => {
      window.removeEventListener('message', receive);
      window.clearInterval(timer);
    };
  }, []);
  return null;
}
