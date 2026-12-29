import { normalizeHost } from './hosts';

export const prescriptionSitePath = '/doctor/prescriptions';

export function prescriptionWorkspaceForSite(host: string): URL | null {
  const configuredHost = process.env.PRESCRIPTIONS_SITE_HOST;
  const configuredOrigin = process.env.PRESCRIPTIONS_CRM_ORIGIN;
  if (!configuredHost || !configuredOrigin || normalizeHost(host) !== normalizeHost(configuredHost)) {
    return null;
  }
  try {
    const crm = new URL(configuredOrigin);
    if (crm.protocol !== 'https:' && !(crm.protocol === 'http:' && process.env.NODE_ENV !== 'production')) {
      return null;
    }
    return new URL('/dashboard/prescriptions', crm.origin);
  } catch {
    return null;
  }
}
