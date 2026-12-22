const FALLBACK_API_URL = 'http://localhost:4000/v1';

function configuredApiUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || FALLBACK_API_URL).replace(/\/$/, '');
}

function isIpv4(host: string): boolean {
  return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(host);
}

function usesSameOriginApi(host: string): boolean {
  // Every public host (platform domains, doctor subdomains and doctors'
  // custom domains) is served by our nginx, which proxies /v1 to the API.
  // Only local development talks to the API port directly.
  return !(
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.localhost') ||
    isIpv4(host)
  );
}

/** Browser and server API base. Same-origin `/v1` is used on every public host. */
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
