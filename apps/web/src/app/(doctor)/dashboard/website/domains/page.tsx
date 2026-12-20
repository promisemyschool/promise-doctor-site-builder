'use client';

import { useEffect, useState } from 'react';
import { platformDoctorHost } from '@/lib/hosts';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { listWebsitesClient } from '@/lib/site-api';
import { Button } from '@/components/ui/button';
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
};

export default function DomainsPage() {
  const qc = useQueryClient();
  const [subdomain, setSubdomain] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [verifyToken, setVerifyToken] = useState('');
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
    },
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
    onSuccess: (domain) => {
      setVerifyToken(domain.verificationToken || '');
      qc.invalidateQueries({ queryKey: ['website-domains', website?.id] });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: (domain: Domain) =>
      apiFetch(`/websites/${website!.id}/domains/${domain.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({
          token: verifyToken || domain.verificationToken,
        }),
      }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['website-domains', website?.id] }),
  });

  if (websitesQuery.isLoading) return <LoadingBlock />;
  if (!website) {
    return (
      <EmptyState
        title="Create a website first"
        action={
          <Link href="/dashboard/website">
            <Button>Go to website</Button>
          </Link>
        }
      />
    );
  }

  const domains = domainsQuery.data || [];
  const custom = domains.filter((d) => d.type === 'CUSTOM');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Domains
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Update the platform subdomain or connect a custom domain. Custom
          domains stay pending until the verification token matches.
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
          </p>
          {domains.length ? (
            <ul className="space-y-1">
              {domains.map((d) => (
                <li key={d.id}>
                  {d.hostname} · {d.status}
                  {d.isPrimary ? ' · primary' : ''}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-500">No domains listed yet.</p>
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
          <p className="text-xs text-slate-500">
            Publish the website to mark the subdomain hostname as verified.
          </p>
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
          {saveCustom.data?.verificationToken ? (
            <p className="text-sm text-slate-700">
              Verification token:{' '}
              <code className="rounded bg-slate-100 px-1">
                {saveCustom.data.verificationToken}
              </code>
            </p>
          ) : null}

          {custom.map((d) => (
            <div
              key={d.id}
              className="space-y-2 rounded-lg border border-slate-100 p-3"
            >
              <p className="text-sm font-medium">
                {d.hostname} · {d.status}
              </p>
              {d.verificationToken ? (
                <p className="text-xs text-slate-500">
                  Token: {d.verificationToken}
                </p>
              ) : null}
              <Input
                placeholder="Paste verification token"
                value={verifyToken}
                onChange={(e) => setVerifyToken(e.target.value)}
              />
              <Button
                disabled={
                  verifyMutation.isPending ||
                  (!verifyToken && !d.verificationToken)
                }
                onClick={() => verifyMutation.mutate(d)}
              >
                Verify domain
              </Button>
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
