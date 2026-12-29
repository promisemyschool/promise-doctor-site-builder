'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { crmOrigin, setToken } from '../../lib/api';

export default function CrmEntry() {
  const router = useRouter();
  useEffect(() => {
    if (!crmOrigin || window.parent === window) return;
    setToken(null);
    let done = false;
    const ready = () => window.parent.postMessage({ type: 'docpress:ready' }, crmOrigin);
    function receive(event: MessageEvent) {
      if (done || event.origin !== crmOrigin || event.source !== window.parent
        || event.data?.type !== 'doctorpages:launch' || typeof event.data.token !== 'string') return;
      const id: unknown = event.data.sessionId;
      if (id != null && (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id))) return;
      done = true;
      setToken(event.data.token);
      router.replace(id ? '/session/' + id : '/');
    }
    window.addEventListener('message', receive);
    const retry = window.setInterval(ready, 3000);
    ready();
    return () => {
      window.clearInterval(retry);
      window.removeEventListener('message', receive);
    };
  }, [router]);
  return <main className="narrow"><p>Open prescriptions from the Doctor Pages dashboard.</p></main>;
}
