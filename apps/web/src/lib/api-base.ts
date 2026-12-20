const FALLBACK_API_URL = 'http://localhost:4000/v1';

function configuredApiUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || FALLBACK_API_URL).replace(/\/$/, '');
}

function isIpv4(host: string): boolean {
  return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host);
}

function usesSameOriginApi(host: string): boolean {
  return (
    host === 'doctorsite.promiseschool.app' ||
    host === 'www.doctorsite.promiseschool.app' ||
    host === 'doctorpages.promiseschool.app' ||
    host === 'www.doctorpages.promiseschool.app' ||
    host === 'doctorpages.site' ||
    host === 'www.doctorpages.site' ||
    host.endsWith('.doctorpages.site') ||
    host === 'doctorsite.app' ||
    host.endsWith('.doctorsite.app')
  );
}

/** Browser and server API base. Same-origin `/v1` is used on the public Doctor Pages hosts. */
export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (usesSameOriginApi(host)) {
      return `${window.location.origin}/v1`;
    }
    if (isIpv4(host)) {
      return `http://${host}:4000/v1`;
    }
    return configuredApiUrl();
  }

  const internal = process.env.API_INTERNAL_URL?.replace(/\/$/, '');
  if (internal) return internal;
  return configuredApiUrl();
}
