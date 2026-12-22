'use client';

import { formatMoney } from '@/lib/format';
import { useT } from '@/lib/i18n';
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
import { buttonClass } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, LoadingBlock } from '@/components/empty-state';
import { DoctorProfileLink } from '@/components/doctor-profile-link';
import { isWebsitePublished } from '@/lib/doctor-profile';
import { formatDate } from '@/lib/format';

type Me = {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
  doctorId: string | null;
  tenants: Array<{ id: string; name: string; slug: string; status: string }>;
};

type Summary = { today: number; pendingRequests: number; feesToday?: number };
type SubscriptionResponse = {
  canPublish: boolean;
  subscription: { currentPeriodEnd: string } | null;
};

const VERIFICATION: Record<string, { value: string; hint: string }> = {
  PENDING: {
    value: 'Pending review',
    hint: 'Our team is checking your details. This does not block your website.',
  },
  APPROVED: { value: 'Verified', hint: 'Your credentials are confirmed.' },
  REJECTED: { value: 'Not approved', hint: 'Update your profile or contact support.' },
  SUSPENDED: { value: 'Suspended', hint: 'Contact support to restore your account.' },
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
  const summaryQuery = useQuery({
    queryKey: ['appointments-summary'],
    queryFn: () => apiFetch<Summary>('/appointments/summary'),
  });
  const billingQuery = useQuery({
    queryKey: ['billing-subscription'],
    queryFn: () => apiFetch<SubscriptionResponse>('/billing/subscription'),
  });

  const websiteIdForReport = (websitesQuery.data?.[0] as WebsiteSummary | undefined)?.id;
  const reportQuery = useQuery({
    queryKey: ['overview-report', websiteIdForReport],
    enabled: !!websiteIdForReport,
    queryFn: () =>
      apiFetch<{ firstParty: { totals: { visitors: number } } }>(
        `/websites/${websiteIdForReport}/analytics/report?days=7`,
      ),
  });
  const t = useT();

  // Wait for the website too, or the cards briefly say "Not created".
  if (
    meQuery.isLoading ||
    websitesQuery.isLoading ||
    billingQuery.isLoading ||
    (!!meQuery.data?.doctorId && doctorQuery.isLoading)
  ) {
    return <LoadingBlock rows={4} />;
  }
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
  const published = isWebsitePublished(website?.status);
  const hasPlan = !!billingQuery.data?.canPublish;
  const verification = doctor
    ? VERIFICATION[doctor.verificationStatus] ?? {
        value: doctor.verificationStatus.toLowerCase(),
        hint: 'Admin review status',
      }
    : { value: 'Not submitted', hint: 'Complete your profile to start review.' };

  if (me.roles?.includes('DOCTOR_STAFF') && !me.roles.includes('DOCTOR_OWNER')) {
    // Assistants work with bookings; the setup checklists are the doctor's.
    return (
      <div className="space-y-6">
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Welcome, {me.fullName}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <StatCard
            title={t("Today's appointments")}
            value={summaryQuery.data ? String(summaryQuery.data.today) : '—'}
            hint={tenant?.name || 'Booked for today'}
            href="/dashboard/appointments"
          />
          <StatCard
            title={t('Pending requests')}
            value={summaryQuery.data ? String(summaryQuery.data.pendingRequests) : '—'}
            hint="Accept or reject them under Appointments"
            href="/dashboard/appointments"
          />
        </div>
      </div>
    );
  }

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
          title={t("Today's appointments")}
          value={summaryQuery.data ? String(summaryQuery.data.today) : '—'}
          hint="Booked for today"
          href="/dashboard/appointments"
        />
        <StatCard
          title={t("Pending requests")}
          value={summaryQuery.data ? String(summaryQuery.data.pendingRequests) : '—'}
          hint={
            summaryQuery.data?.pendingRequests
              ? 'Waiting for you to accept or reject'
              : 'You are all caught up'
          }
          href="/dashboard/appointments"
        />
        <StatCard
          title={t("Visitors, last 7 days")}
          value={reportQuery.data ? String(reportQuery.data.firstParty.totals.visitors) : '—'}
          hint="People who opened your site"
          href="/dashboard/analytics"
        />
        <StatCard
          title={t("Fees booked today")}
          value={summaryQuery.data?.feesToday !== undefined ? formatMoney(summaryQuery.data.feesToday, '৳0') : '—'}
          hint="From accepted and completed visits"
        />
        <StatCard title="Verification" value={verification.value} hint={verification.hint} />
        <StatCard
          title="Clinic account"
          value={tenant?.status || '—'}
          hint={tenant?.name || 'Your clinic'}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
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
            <CardTitle>{t('Onboarding checklist')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ChecklistItem done label="Create Doctor Pages account" />
            <ChecklistItem
              done={!!doctor?.specialty}
              label="Select medical specialty"
              href="/dashboard/profile"
            />
            <ChecklistItem
              done={!!doctor?.professionalTitle || !!doctor?.biography}
              label="Complete professional profile"
              href="/dashboard/profile"
            />
            <ChecklistItem
              done={!!website?.templateId}
              label="Choose a website template"
              href="/dashboard/website"
            />
            <ChecklistItem
              done={hasPlan}
              label="Purchase a plan with bKash to publish"
              href="/dashboard/billing"
              note={
                hasPlan && billingQuery.data?.subscription
                  ? `Active until ${formatDate(billingQuery.data.subscription.currentPeriodEnd)}`
                  : undefined
              }
            />
            <ChecklistItem
              done={published}
              label="Publish on subdomain"
              href="/dashboard/website/builder"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('Quick actions')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link href="/dashboard/profile" className={buttonClass('outline', 'md', 'w-full justify-start')}>
                <UserRound className="h-4 w-4" />
                Edit profile
              </Link>
            <Link href="/dashboard/website/builder" className={buttonClass('outline', 'md', 'w-full justify-start')}>
                <PencilLine className="h-4 w-4" />
                Edit website
              </Link>
            {website ? (
              <Link href={`/preview/${website.id}`} className={buttonClass('outline', 'md', 'w-full justify-start')}>
                  <Globe2 className="h-4 w-4" />
                  Preview website
                </Link>
            ) : (
              <Link href="/dashboard/website" className={buttonClass('outline', 'md', 'w-full justify-start')}>
                  <Globe2 className="h-4 w-4" />
                  Create website
                </Link>
            )}
            <Link href="/dashboard/appointments" className={buttonClass('outline', 'md', 'w-full justify-start')}>
                <CalendarDays className="h-4 w-4" />
                Manage appointments
              </Link>
            <Link href="/dashboard/blog" className={buttonClass('outline', 'md', 'w-full justify-start')}>
                <FileText className="h-4 w-4" />
                Add blog post
              </Link>
          </CardContent>
        </Card>
      </div>

      {website ? <DoctorProfileLink website={website} /> : null}

      <Card>
        <CardHeader>
          <CardTitle>Search (SEO) checklist</CardTitle>
        </CardHeader>
        <CardContent>
          <ChecklistItem done={published} label="Site is published" href="/dashboard/website/builder" />
          <ChecklistItem done={!!doctor?.biography} label="Biography written" href="/dashboard/profile" />
          <ChecklistItem done={!!doctor?.professionalTitle} label="Degrees or title shown" href="/dashboard/profile" />
          <ChecklistItem done={!!website?.customDomain} label="Own domain connected (optional)" href="/dashboard/website/domains" />
        </CardContent>
      </Card>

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
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  title,
  value,
  hint,
  href,
}: {
  title: string;
  value: string;
  hint: string;
  href?: string;
}) {
  const card = (
    <Card className={href ? 'transition hover:border-teal-300' : undefined}>
      <CardContent className="pt-5">
        <p className="text-sm text-slate-500">{title}</p>
        <p className="mt-2 text-xl font-semibold capitalize text-slate-900">
          {value}
        </p>
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      </CardContent>
    </Card>
  );
  return href ? <Link href={href}>{card}</Link> : card;
}

function ChecklistItem({
  done,
  label,
  href,
  note,
}: {
  done: boolean;
  label: string;
  href?: string;
  note?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2">
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs ${
          done ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-400'
        }`}
      >
        {done ? '✓' : ''}
      </span>
      <span className="flex-1 text-sm text-slate-700">
        {label}
        {note ? <span className="ml-2 text-xs text-slate-500">{note}</span> : null}
      </span>
      {!done && href ? (
        <Link href={href} className="text-sm font-medium text-teal-700 hover:underline">
          Do this
        </Link>
      ) : null}
    </div>
  );
}
