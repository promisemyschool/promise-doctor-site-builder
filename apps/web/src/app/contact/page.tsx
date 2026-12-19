import { Suspense } from 'react';
import { PreviewSectionRedirect } from '@/components/preview-section-redirect';

export default function ContactRedirectPage() {
  return (
    <Suspense fallback={<main className="p-8 text-sm text-slate-600">Opening contact…</main>}>
      <PreviewSectionRedirect hash="contact" />
    </Suspense>
  );
}
