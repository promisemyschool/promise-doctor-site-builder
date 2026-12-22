'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  isWebsitePublished,
  resolveDoctorProfileHref,
  type DoctorProfileWebsite,
} from '@/lib/doctor-profile';

export function DoctorProfileLink({
  website,
}: {
  website: DoctorProfileWebsite;
}) {
  const published = isWebsitePublished(website.status);
  const [href, setHref] = useState(`/preview/${website.id}`);

  useEffect(() => {
    setHref(resolveDoctorProfileHref(website));
  }, [website]);

  const [copied, setCopied] = useState(false);
  const external = href.startsWith('http');

  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="min-w-0">
          <p className="text-sm text-slate-500">Doctor profile</p>
          {external ? (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="mt-1 block truncate font-medium text-teal-700 hover:underline"
            >
              {href}
            </a>
          ) : (
            <Link
              href={href}
              target="_blank"
              className="mt-1 block truncate font-medium text-teal-700 hover:underline"
            >
              {href}
            </Link>
          )}
          <p className="mt-1 text-xs text-slate-500">
            {published
              ? 'Live public profile for this doctor.'
              : 'Preview of the doctor profile until the site is published.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {external ? (
            <a href={href} target="_blank" rel="noreferrer" className={buttonClass('outline')}>
              Open profile
            </a>
          ) : (
            <Link href={href} target="_blank" className={buttonClass('outline')}>
              Open profile
            </Link>
          )}
          {published && external ? (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(href).then(() => setCopied(true));
                }}
              >
                {copied ? 'Link copied' : 'Copy link'}
              </Button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(href)}`}
                target="_blank"
                rel="noreferrer"
                className={buttonClass('outline')}
              >
                Share on WhatsApp
              </a>
            </>
          ) : null}
          <Link href="/dashboard/website/domains" className={buttonClass('outline', 'md')}>Manage domains</Link>
        </div>
      </CardContent>
    </Card>
  );
}
