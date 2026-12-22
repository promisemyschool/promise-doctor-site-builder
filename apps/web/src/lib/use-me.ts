import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

export type Me = {
  id: string;
  fullName: string;
  phone: string | null;
  roles: string[];
  twoFactorEnabled?: boolean;
};

export function useMe() {
  const query = useQuery({ queryKey: ['auth-me'], queryFn: () => apiFetch<Me>('/auth/me') });
  const roles = query.data?.roles ?? [];
  return { ...query, isStaff: roles.includes('DOCTOR_STAFF') && !roles.includes('DOCTOR_OWNER') };
}
