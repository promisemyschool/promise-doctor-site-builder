'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  CalendarDays,
  BarChart3,
  CreditCard,
  FileText,
  Globe2,
  LayoutDashboard,
  LogOut,
  PanelLeft,
  Settings2,
  Stethoscope,
  UserRound,
  X,
  LifeBuoy,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { clearTokens } from '@/lib/auth-storage';
import { useT } from '@/lib/i18n';
import { useMe } from '@/lib/use-me';
import { Button } from '@/components/ui/button';

const nav = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/profile', label: 'Profile', icon: UserRound },
  { href: '/dashboard/website', label: 'Website', icon: Globe2 },
  { href: '/dashboard/chambers', label: 'Chambers', icon: Building2 },
  { href: '/dashboard/services', label: 'Services', icon: Stethoscope },
  { href: '/dashboard/appointments', label: 'Appointments', icon: CalendarDays },
  { href: '/dashboard/patients', label: 'Patients', icon: Users },
  { href: '/dashboard/prescriptions', label: 'Prescriptions', icon: FileText },
  { href: '/dashboard/blog', label: 'Blog', icon: FileText },
  { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/dashboard/billing', label: 'Services & billing', icon: CreditCard },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings2 },
  { href: '/dashboard/support', label: 'Support', icon: LifeBuoy },
];

/** What an assistant's login can use. */
const STAFF_PAGES = ['/dashboard', '/dashboard/appointments', '/dashboard/patients', '/dashboard/settings', '/dashboard/support'];

export function DoctorSidebar({
  mobileOpen = false,
  onClose,
}: {
  mobileOpen?: boolean;
  onClose?: () => void;
}) {
  const t = useT();
  const { isStaff } = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [desktopCollapsed, setCollapsed] = useState(false);
  // The drawer on small screens always shows labels.
  const collapsed = desktopCollapsed && !mobileOpen;

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 md:hidden"
          aria-hidden="true"
          onClick={onClose}
        />
      ) : null}
    <aside
      id="doctor-sidebar"
      className={cn(
        'fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col border-r border-slate-200 bg-white transition-all md:sticky md:top-0 md:z-auto md:translate-x-0',
        mobileOpen ? 'translate-x-0' : '-translate-x-full',
        desktopCollapsed ? 'md:w-[72px]' : 'md:w-64',
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-4">
        {!collapsed && (
          <div className="font-[family-name:var(--font-display)] text-lg font-semibold text-teal-800">
            Doctor Pages
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          aria-label="Toggle sidebar"
          className="hidden md:inline-flex"
          onClick={() => setCollapsed((v) => !v)}
        >
          <PanelLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Close menu"
          className="md:hidden"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {nav.filter((item) => !isStaff || STAFF_PAGES.includes(item.href)).map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              title={collapsed ? t(item.label) : undefined}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
                active
                  ? 'bg-teal-50 text-teal-800'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{t(item.label)}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-slate-100 p-3">
        <Button
          variant="ghost"
          className="w-full justify-start"
          onClick={() => {
            clearTokens();
            queryClient.clear();
            router.push('/login');
          }}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>{t('Sign out')}</span>}
        </Button>
      </div>
    </aside>
    </>
  );
}
