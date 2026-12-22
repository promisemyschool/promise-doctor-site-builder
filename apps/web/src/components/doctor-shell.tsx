'use client';

import { usePathname } from 'next/navigation';
import { CalendarDays, LayoutDashboard, Settings2, Users } from 'lucide-react';
import { ExternalLink, Menu } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { isWebsitePublished, resolveDoctorProfileHref } from '@/lib/doctor-profile';
import { listWebsitesClient } from '@/lib/site-api';
import { DoctorSidebar } from '@/components/doctor-sidebar';
import { EmailVerifyBanner } from '@/components/email-verify-banner';
import { Button } from '@/components/ui/button';
import { FeedbackProvider } from '@/components/feedback';

function PortalHeaderInfo() {
  const meQuery = useQuery({
    queryKey: ['auth-me'],
    queryFn: () => apiFetch<{ fullName: string }>('/auth/me'),
  });
  const websitesQuery = useQuery({ queryKey: ['websites'], queryFn: listWebsitesClient });
  const summaryQuery = useQuery({
    queryKey: ['appointments-summary'],
    queryFn: () => apiFetch<{ today: number; pendingRequests: number }>('/appointments/summary'),
    refetchInterval: 60_000,
  });
  const website = websitesQuery.data?.[0];
  const published = website ? isWebsitePublished(website.status) : false;
  const t = useT();
  const pending = summaryQuery.data?.pendingRequests ?? 0;

  return (
    <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
      <h1 className="truncate text-sm font-medium text-slate-500">
        {meQuery.data?.fullName ? (
          <>
            <span className="text-slate-900">{meQuery.data.fullName}</span>
            <span className="hidden sm:inline"> · {t('Doctor Portal')}</span>
          </>
        ) : (
          'Doctor Portal'
        )}
      </h1>
      <div className="flex shrink-0 items-center gap-2">
        {pending > 0 ? (
          <Link
            href="/dashboard/appointments"
            className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800 hover:bg-amber-200"
          >
            {pending} pending request{pending === 1 ? '' : 's'}
          </Link>
        ) : null}
        {website && published ? (
          <a
            href={resolveDoctorProfileHref(website)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {t('View my site')}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : null}
      </div>
    </div>
  );
}

/** Shown when the paid plan ends within 7 days. */
function PlanReminder() {
  const q = useQuery({
    queryKey: ['billing-subscription'],
    queryFn: () =>
      apiFetch<{ canPublish: boolean; subscription: { currentPeriodEnd: string } | null }>(
        '/billing/subscription',
      ),
  });
  const end = q.data?.canPublish ? q.data.subscription?.currentPeriodEnd : null;
  if (!end) return null;
  const msLeft = new Date(end).getTime() - Date.now();
  const daysLeft = Math.ceil(msLeft / 86_400_000);
  if (daysLeft > 7 || daysLeft < 0) return null;
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900 md:px-6">
      Website maintenance ends on {formatDate(end)} ({daysLeft <= 0 ? 'today' : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}).{' '}
      <Link href="/dashboard/billing" className="font-medium underline">
        Renew now
      </Link>{' '}
      to keep your website published.
    </div>
  );
}

const BOTTOM = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/appointments', label: 'Appointments', icon: CalendarDays },
  { href: '/dashboard/patients', label: 'Patients', icon: Users },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings2 },
];

/** Thumb-reach navigation on phones; the full menu stays behind ☰. */
function BottomNav() {
  const t = useT();
  const pathname = usePathname();
  return (
    <nav aria-label="Quick menu" className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-slate-200 bg-white md:hidden print:hidden">
      {BOTTOM.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? 'page' : undefined}
          className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${pathname === href ? 'font-semibold text-teal-700' : 'text-slate-600'}`}
        >
          <Icon className="h-5 w-5" />
          {t(label)}
        </Link>
      ))}
    </nav>
  );
}

export function DoctorShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <FeedbackProvider>
    <div className="flex min-h-screen bg-[#f8fafb]">
      <DoctorSidebar mobileOpen={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur md:px-6 md:py-4">
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden"
            aria-label="Open menu"
            aria-controls="doctor-sidebar"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <PortalHeaderInfo />
        </header>
        <PlanReminder />
        <EmailVerifyBanner />
        <main className="flex-1 p-4 pb-24 md:p-6">
          <div className="max-w-6xl">{children}</div>
        </main>
        <BottomNav />
      </div>
    </div>
    </FeedbackProvider>
  );
}
