import { Suspense } from 'react';
import { PreviewSectionRedirect } from '@/components/preview-section-redirect';

export default function AboutRedirectPage() {
  return (
    <Suspense fallback={<main className="p-8 text-sm text-slate-600">Opening About…</main>}>
      <PreviewSectionRedirect hash="profile" />
    </Suspense>
  );
}
