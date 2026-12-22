'use client';

import { isWebsitePublished } from '@/lib/doctor-profile';
import { useEffect, useState } from 'react';
import { platformDoctorHost } from '@/lib/hosts';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { errorMessage, useFeedback } from '@/components/feedback';
import { listWebsitesClient } from '@/lib/site-api';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState, LoadingBlock } from '@/components/empty-state';

type Domain = {
  id: string;
  hostname: string;
  type: string;
  status: string;
  isPrimary: boolean;
  verificationToken?: string | null;
  sslStatus?: 'NONE' | 'PENDING' | 'ACTIVE';
  sslLastError?: string | null;
};

const SERVER_IP = process.env.NEXT_PUBLIC_PUBLIC_SERVER_IP || '193.187.129.235';

function sslLabel(d: Domain) {
  if (d.status !== 'VERIFIED') return null;
  if (d.sslStatus === 'ACTIVE') return 'HTTPS active';
  if (d.sslLastError) return 'HTTPS certificate failed, retrying';
  return 'HTTPS certificate being issued (usually under 5 minutes)';
}

export default function DomainsPage() {
  const qc = useQueryClient();
  const [subdomain, setSubdomain] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [hostSuffix, setHostSuffix] = useState('doctorpages.site');

  useEffect(() => {
    setHostSuffix(platformDoctorHost('site', window.location.hostname).replace(/^site\./, ''));
  }, []);

  const websitesQuery = useQuery({
    queryKey: ['websites'],
    queryFn: listWebsitesClient,
  });
  const website = websitesQuery.data?.[0];

  const domainsQuery = useQuery({
    queryKey: ['website-domains', website?.id],
    enabled: !!website?.id,
    queryFn: () => apiFetch<Domain[]>(`/websites/${website!.id}/domains`),
  });

  const feedback = useFeedback();
  const saveSubdomain = useMutation({
    mutationFn: () =>
      apiFetch(`/websites/${website!.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          subdomain: subdomain.toLowerCase().replace(/[^a-z0-9-]/g, ''),
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['websites'] });
      qc.invalidateQueries({ queryKey: ['website-domains', website?.id] });
      feedback.success('Subdomain saved.');
    },
    onError: (e) => feedback.error(`Could not save subdomain: ${errorMessage(e)}`),
  });

  const saveCustom = useMutation({
    mutationFn: () =>
      apiFetch<Domain>(`/websites/${website!.id}/domains`, {
        method: 'POST',
        body: JSON.stringify({
          hostname: customDomain.toLowerCase().trim(),
          type: 'CUSTOM',
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['website-domains', website?.id] });
      feedback.success('Domain added. Follow the DNS steps below, then verify it.');
    },
    onError: (e) => feedback.error(`Could not add domain: ${errorMessage(e)}`),
  });

  const verifyMutation = useMutation({
    mutationFn: (domain: Domain) =>
      apiFetch(`/websites/${website!.id}/domains/${domain.id}/verify`, {
        method: 'POST',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['website-domains', website?.id] });
      feedback.success('Verification checked. See the domain status below.');
    },
    onError: (e) => feedback.error(`Could not verify domain: ${errorMessage(e)}`),
  });

  if (websitesQuery.isLoading) return <LoadingBlock />;
  if (!website) {
    return (
      <EmptyState
        title="Create a website first"
        action={
          <Link href="/dashboard/website" className={buttonClass('primary', 'md')}>Go to website</Link>
        }
      />
    );
  }

  const domains = domainsQuery.data || [];
  const custom = domains.filter((d) => d.type === 'CUSTOM');
  const published = isWebsitePublished(website.status);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Domains
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Update the platform subdomain or connect a custom domain. A custom
          domain goes live once its DNS records check out; HTTPS is then set
          up automatically.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current connection</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            Subdomain:{' '}
            <strong>
              {website.subdomain
                ? `${website.subdomain}.${hostSuffix}`
                : 'Not claimed'}
            </strong>
            {website.subdomain ? (
              <span className="text-slate-500">
                {' '}
                · {published ? 'live' : 'goes live when you publish'}
              </span>
            ) : null}
          </p>
          {domains.length ? (
            <ul className="space-y-1">
              {domains.map((d) => (
                <li key={d.id}>
                  {d.hostname} · {d.status}
                  {d.isPrimary ? ' · primary' : ''}
                  {sslLabel(d) ? ` · ${sslLabel(d)}` : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-500">No custom domain connected.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Platform subdomain</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Label>Subdomain</Label>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              placeholder={website.subdomain || 'dr-rahman'}
              value={subdomain}
              onChange={(e) => setSubdomain(e.target.value)}
              className="max-w-xs"
            />
            <span className="text-sm text-slate-500">.{hostSuffix}</span>
          </div>
          <Button
            disabled={!subdomain.trim() || saveSubdomain.isPending}
            onClick={() => saveSubdomain.mutate()}
          >
            Save subdomain
          </Button>
          {!published ? (
            <p className="text-xs text-slate-500">
              The subdomain goes live when you publish the website.
            </p>
          ) : null}
          {saveSubdomain.isError ? (
            <p className="text-sm text-red-600">
              {(saveSubdomain.error as Error).message}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Custom domain</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Label>Hostname</Label>
          <Input
            placeholder="www.myclinic.com"
            value={customDomain}
            onChange={(e) => setCustomDomain(e.target.value)}
            className="max-w-md"
          />
          <Button
            variant="outline"
            disabled={!customDomain.trim() || saveCustom.isPending}
            onClick={() => saveCustom.mutate()}
          >
            Add domain
          </Button>
          {custom.map((d) => (
            <div
              key={d.id}
              className="space-y-3 rounded-lg border border-slate-200 p-4"
            >
              <p className="text-sm font-medium">
                {d.hostname} · {d.status}
                {sslLabel(d) ? (
                  <span className="ml-2 text-xs font-normal text-slate-500">
                    {sslLabel(d)}
                  </span>
                ) : null}
              </p>
              {d.status !== 'VERIFIED' && d.verificationToken ? (
                <>
                  <p className="text-sm text-slate-600">
                    At your domain registrar (or DNS provider), add these two
                    records, then press Verify. DNS changes can take up to an
                    hour to show up.
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-slate-500">
                        <tr>
                          <th className="py-1 pr-3">Type</th>
                          <th className="py-1 pr-3">Name / Host</th>
                          <th className="py-1">Value</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono text-slate-800">
                        <tr>
                          <td className="py-1 pr-3">TXT</td>
                          <td className="py-1 pr-3">_doctorpages.{d.hostname}</td>
                          <td className="py-1 break-all">{d.verificationToken}</td>
                        </tr>
                        <tr>
                          <td className="py-1 pr-3">A</td>
                          <td className="py-1 pr-3">{d.hostname}</td>
                          <td className="py-1">{SERVER_IP}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-slate-500">
                    For a www address you can use a CNAME to {hostSuffix}{' '}
                    instead of the A record. Some providers want only the part
                    before your domain in the Name field (for example{' '}
                    <code>_doctorpages.www</code>).
                  </p>
                  <Button
                    disabled={verifyMutation.isPending}
                    onClick={() => verifyMutation.mutate(d)}
                  >
                    {verifyMutation.isPending ? 'Checking DNS…' : 'Verify domain'}
                  </Button>
                </>
              ) : null}
            </div>
          ))}
          {saveCustom.isError || verifyMutation.isError ? (
            <p className="text-sm text-red-600">
              {(
                (saveCustom.error || verifyMutation.error) as Error
              )?.message || 'Request failed'}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
