import { Suspense } from 'react';
import { PreviewSectionRedirect } from '@/components/preview-section-redirect';

export default function ServicesRedirectPage() {
  return (
    <Suspense fallback={<main className="p-8 text-sm text-slate-600">Opening Services…</main>}>
      <PreviewSectionRedirect hash="services" />
    </Suspense>
  );
}
