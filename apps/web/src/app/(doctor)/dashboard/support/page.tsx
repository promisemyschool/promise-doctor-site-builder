'use client';

import Link from 'next/link';
import { CONTACT_EMAIL, CONTACT_PHONE } from '@/app/(legal)/legal-meta';
import { useT } from '@/lib/i18n';
import { buttonClass } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const HELP = [
  ['Publish your site', 'Choose a template under Website, then Publish in the builder. Publishing needs active website maintenance.'],
  ['Change visiting hours', 'Chambers, then Edit. Tick open days and set times. Add holidays in the same form.'],
  ['A patient cannot find a time', 'Check the day is ticked open, is not a holiday, and the daily limit is not reached.'],
  ['Give your assistant access', 'Settings, then Staff accounts.'],
];

export default function SupportPage() {
  const t = useT();
  return (
    <div className="space-y-6">
      <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">{t('Support')}</h2>
      <Card>
        <CardHeader>
          <CardTitle>Contact us</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <a className={buttonClass()} href={`tel:${CONTACT_PHONE}`}>Call {CONTACT_PHONE}</a>
          <a className={buttonClass('outline')} href={`https://wa.me/88${CONTACT_PHONE}`} target="_blank" rel="noreferrer">WhatsApp</a>
          <a className={buttonClass('outline')} href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </CardContent>
      </Card>
      {HELP.map(([q, a]) => (
        <Card key={q}>
          <CardContent className="py-4 text-sm">
            <p className="font-medium text-slate-900">{q}</p>
            <p className="mt-1 text-slate-600">{a}</p>
          </CardContent>
        </Card>
      ))}
      <p className="text-xs text-slate-500">
        <Link href="/privacy" className="underline">Privacy</Link> · <Link href="/terms" className="underline">Terms</Link>
      </p>
    </div>
  );
}
