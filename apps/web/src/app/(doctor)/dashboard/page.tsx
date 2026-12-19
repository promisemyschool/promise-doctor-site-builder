'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarDays,
  FileText,
  Globe2,
  PencilLine,
  UserRound,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { listWebsitesClient, type WebsiteSummary } from '@/lib/site-api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingBlock } from '@/components/empty-state';

type Me = {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
  doctorId: string | null;
  tenants: Array<{ id: string; name: string; slug: string; status: string }>;
};

type DoctorMe = {
  id: string;
  verificationStatus: string;
  professionalTitle: string | null;
  biography?: string | null;
  specialty?: { name: string } | null;
  tenant?: { name: string; slug: string; status: string } | null;
};

export default function DoctorDashboardPage() {
  const meQuery = useQuery({
    queryKey: ['auth-me'],
    queryFn: () => apiFetch<Me>('/auth/me'),
  });

  const doctorQuery = useQuery({
    queryKey: ['doctor-me'],
    queryFn: () => apiFetch<DoctorMe>('/doctors/me'),
    enabled: !!meQuery.data?.doctorId,
  });

  const websitesQuery = useQuery({
    queryKey: ['websites'],
    queryFn: listWebsitesClient,
  });

  if (meQuery.isLoading) return <LoadingBlock rows={4} />;
  if (meQuery.isError) {
    return <ErrorState message="Unable to load your account. Please sign in again." />;
  }
  if (websitesQuery.isError) {
    return <ErrorState message="Unable to load websites. Confirm the API is running." />;
  }

  const me = meQuery.data!;
  const doctor = doctorQuery.data;
  const tenant = me.tenants?.[0];
  const website = websitesQuery.data?.[0] as WebsiteSummary | undefined;
  const published =
    website?.status === 'published' || website?.status === 'PUBLISHED';
  const subdomainUrl = website?.subdomain
    ? `http://${website.subdomain}.doctorsite.localhost:3000`
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Welcome, {me.fullName}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Manage your profile, website, chambers, and appointments from one place.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Verification"
          value={doctor?.verificationStatus || '—'}
          hint="Admin review status"
        />
        <StatCard
          title="Tenant"
          value={tenant?.status || '—'}
          hint={tenant?.name || 'No tenant'}
        />
        <StatCard
          title="Website"
          value={
            website
              ? published
                ? 'Published'
                : website.status || 'Draft'
              : 'Not created'
          }
          hint={website?.name || 'Create your site'}
        />
        <StatCard
          title="Domain"
          value={website?.subdomain || website?.customDomain || 'Not connected'}
          hint={published ? 'Live subdomain' : 'Publish to activate'}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Onboarding checklist</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ChecklistItem done label="Create DoctorSite account" />
            <ChecklistItem
              done={!!doctor?.specialty}
              label="Select medical specialty"
            />
            <ChecklistItem
              done={!!doctor?.professionalTitle || !!doctor?.biography}
              label="Complete professional profile"
            />
            <ChecklistItem
              done={!!website?.templateId}
              label="Choose a website template"
            />
            <ChecklistItem
              done={published}
              label="Purchase a plan with bKash to publish"
            />
            <ChecklistItem done={!!published} label="Publish on subdomain" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link href="/dashboard/profile">
              <Button variant="outline" className="w-full justify-start">
                <UserRound className="h-4 w-4" />
                Edit profile
              </Button>
            </Link>
            <Link href="/dashboard/website/builder">
              <Button variant="outline" className="w-full justify-start">
                <PencilLine className="h-4 w-4" />
                Edit website
              </Button>
            </Link>
            {website ? (
              <Link href={`/preview/${website.id}`}>
                <Button variant="outline" className="w-full justify-start">
                  <Globe2 className="h-4 w-4" />
                  Preview website
                </Button>
              </Link>
            ) : (
              <Link href="/dashboard/website">
                <Button variant="outline" className="w-full justify-start">
                  <Globe2 className="h-4 w-4" />
                  Create website
                </Button>
              </Link>
            )}
            <Link href="/dashboard/appointments">
              <Button variant="outline" className="w-full justify-start">
                <CalendarDays className="h-4 w-4" />
                Manage appointments
              </Button>
            </Link>
            <Link href="/dashboard/blog">
              <Button variant="outline" className="w-full justify-start">
                <FileText className="h-4 w-4" />
                Add blog post
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {website && subdomainUrl && published ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-5">
            <div>
              <p className="text-sm text-slate-500">Your live site</p>
              <a
                href={subdomainUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 font-medium text-teal-700 hover:underline"
              >
                {website.subdomain}.doctorsite.localhost
              </a>
            </div>
            <Link href="/dashboard/website/domains">
              <Button variant="outline">Manage domains</Button>
            </Link>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Practice summary</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm text-slate-700 md:grid-cols-2">
          <div>
            <p className="text-slate-500">Email</p>
            <p className="font-medium">{me.email}</p>
          </div>
          <div>
            <p className="text-slate-500">Specialty</p>
            <p className="font-medium">{doctor?.specialty?.name || '—'}</p>
          </div>
          <div>
            <p className="text-slate-500">Clinic</p>
            <p className="font-medium">{tenant?.name || '—'}</p>
          </div>
          <div>
            <p className="text-slate-500">Tenant slug</p>
            <p className="font-medium">{tenant?.slug || '—'}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  title,
  value,
  hint,
}: {
  title: string;
  value: string;
  hint: string;
}) {
  return (
    <Card>
      <CardContent className="pt-5">
        <p className="text-sm text-slate-500">{title}</p>
        <p className="mt-2 text-xl font-semibold capitalize text-slate-900">
          {value}
        </p>
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      </CardContent>
    </Card>
  );
}

function ChecklistItem({ done, label }: { done: boolean; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2">
      <span
        className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${
          done ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-400'
        }`}
      >
        {done ? '✓' : ''}
      </span>
      <span className="text-sm text-slate-700">{label}</span>
    </div>
  );
}
