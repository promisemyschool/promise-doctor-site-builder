'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CreditCard,
  Globe2,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { clearTokens } from '@/lib/auth-storage';
import { Button } from '@/components/ui/button';

const nav = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/doctors', label: 'Doctors', icon: Users },
  { href: '/admin/specialties', label: 'Specialties', icon: Stethoscope },
  { href: '/admin/templates', label: 'Templates', icon: LayoutTemplate },
  { href: '/admin/websites', label: 'Websites', icon: Globe2 },
  { href: '/admin/services', label: 'Services & pricing', icon: CreditCard },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  return (
    <aside className="flex h-screen w-64 flex-col bg-[#0b1f33] text-slate-100">
      <div className="border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <div>
            <p className="font-[family-name:var(--font-display)] text-lg font-semibold">
              Doctor Pages
            </p>
            <p className="text-xs text-slate-400">Super Admin</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {nav.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== '/admin' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
                active
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white',
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Button
          variant="ghost"
          className="w-full justify-start text-slate-300 hover:bg-white/5 hover:text-white"
          onClick={() => {
            clearTokens();
            queryClient.clear();
            router.push('/login');
          }}
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </aside>
  );
}
