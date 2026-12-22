'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { setRememberMe, setTokens } from '@/lib/auth-storage';

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: { id: string; roles?: string[] };
};

const DOCTOR_NEXT = ['/dashboard', '/preview', '/about', '/services', '/contact'];

/** Store tokens and send the user to `next` (if allowed) or their portal. */
export function useAuthRedirect() {
  const router = useRouter();
  const params = useSearchParams();
  const queryClient = useQueryClient();
  return (data: AuthResponse, fallbackOverride?: string, remember = true) => {
    setRememberMe(remember);
    setTokens(data.accessToken, data.refreshToken);
    queryClient.clear();
    const isAdmin = !!data.user.roles?.some((r) =>
      ['SUPER_ADMIN', 'PLATFORM_ADMIN'].includes(r),
    );
    const next = params.get('next');
    const nextAllowed =
      !!next &&
      next.startsWith('/') &&
      !next.startsWith('//') &&
      (isAdmin ? next.startsWith('/admin') : DOCTOR_NEXT.some((p) => next.startsWith(p)));
    router.push(nextAllowed ? next : fallbackOverride || (isAdmin ? '/admin' : '/dashboard'));
  };
}
