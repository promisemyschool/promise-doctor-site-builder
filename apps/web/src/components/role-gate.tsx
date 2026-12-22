'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { apiFetch, ApiError } from '@/lib/api';
import { LoadingBlock } from '@/components/empty-state';

type Me = {
  roles: string[];
};

const ADMIN_ROLES = ['SUPER_ADMIN', 'PLATFORM_ADMIN'];

function isAdmin(roles: string[] | undefined) {
  return !!roles?.some((role) => ADMIN_ROLES.includes(role));
}

export function RoleGate({
  allow,
  children,
  fallback,
}: {
  fallback?: React.ReactNode;
  allow: 'doctor' | 'admin';
  children: React.ReactNode;
}) {
  const router = useRouter();
  const meQuery = useQuery({
    queryKey: ['auth-me'],
    queryFn: () => apiFetch<Me>('/auth/me'),
  });

  const admin = isAdmin(meQuery.data?.roles);
  const allowed =
    !!meQuery.data && (allow === 'admin' ? admin : !admin);

  useEffect(() => {
    if (meQuery.isError) {
      const status = meQuery.error instanceof ApiError ? meQuery.error.status : 0;
      if (status === 401) router.replace('/login');
      return;
    }
    if (!meQuery.data) return;
    if (allow === 'doctor' && admin) router.replace('/admin');
    if (allow === 'admin' && !admin) router.replace('/dashboard');
  }, [admin, allow, meQuery.data, meQuery.error, meQuery.isError, router]);

  if (meQuery.isLoading || !allowed) {
    return <>{fallback ?? <LoadingBlock />}</>;
  }

  return <>{children}</>;
}
