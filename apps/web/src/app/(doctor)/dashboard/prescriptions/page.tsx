'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { useMe } from '@/lib/use-me';

function Workspace() {
  const appointmentId = useSearchParams().get('appointment') ?? undefined;
  const me = useMe();
  const owner = me.data?.roles.includes('DOCTOR_OWNER') === true;
  const frame = useRef<HTMLIFrameElement>(null);
  const [error, setError] = useState('');
  const config = useQuery({
    queryKey: ['prescriptions-config', me.data?.id],
    queryFn: () => apiFetch<{ webOrigin: string | null }>('/prescriptions/config'),
    enabled: owner,
  });
  const origin = config.data?.webOrigin;

  useEffect(() => {
    if (!origin) return;
    let disposed = false;
    let pending = false;
    async function receive(event: MessageEvent) {
      const child = frame.current?.contentWindow;
      if (!child || disposed || pending || event.source !== child || event.origin !== origin
        || event.data?.type !== 'docpress:ready') return;
      pending = true;
      try {
        const launch = await apiFetch<{ token: string; sessionId: string | null }>('/prescriptions/launch', {
          method: 'POST',
          body: JSON.stringify(event.data.refresh === true ? {} : { appointmentId }),
        });
        if (!disposed) {
          child.postMessage({ type: 'doctorpages:launch', ...launch }, origin!);
          setError('');
        }
      } catch (failure) {
        if (!disposed) setError(failure instanceof Error ? failure.message : 'Could not open prescriptions.');
      } finally {
        pending = false;
      }
    }
    window.addEventListener('message', receive);
    return () => {
      disposed = true;
      window.removeEventListener('message', receive);
    };
  }, [origin, appointmentId]);

  if (me.isPending || (owner && config.isPending)) return <p>Loading prescriptions…</p>;
  if (!owner) return <p>Prescriptions are available to the doctor account.</p>;
  if (!origin) return <p>The prescription workspace is unavailable.</p>;
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Prescriptions</h2>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <iframe key={appointmentId} ref={frame} src={origin + '/crm'} title="Prescription workspace"
        allow="microphone; clipboard-write" referrerPolicy="no-referrer"
        className="h-[calc(100dvh-10rem)] min-h-[36rem] w-full rounded-xl border bg-white" />
    </section>
  );
}

export default function PrescriptionsPage() {
  return <Suspense fallback={<p>Loading prescriptions…</p>}><Workspace /></Suspense>;
}
