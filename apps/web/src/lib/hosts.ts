const PLATFORM_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  'doctorsite.localhost',
  'www.doctorsite.localhost',
  'app.doctorsite.localhost',
  'doctorsite.app',
  'www.doctorsite.app',
  'app.doctorsite.app',
  'doctorsite.promiseschool.app',
  'www.doctorsite.promiseschool.app',
  'doctorpages.site',
  'www.doctorpages.site',
  'app.doctorpages.site',
  'doctorpages.promiseschool.app',
  'www.doctorpages.promiseschool.app',
]);

const DOCTOR_HOST_SUFFIXES = [
  '.doctorsite.localhost',
  '.doctorsite.app',
  '.doctorpages.site',
] as const;

export function normalizeHost(hostHeader: string | null): string {
  if (!hostHeader) return 'localhost';
  return hostHeader.split(':')[0].toLowerCase();
}

export function isIpv4Host(host: string): boolean {
  return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(normalizeHost(host));
}

export function isPlatformAppHost(host: string): boolean {
  const h = normalizeHost(host);
  return PLATFORM_HOSTS.has(h) || isIpv4Host(h);
}

/** Returns tenant subdomain if host is a doctor site subdomain. */
export function getDoctorSubdomain(host: string): string | null {
  const h = normalizeHost(host);

  for (const suffix of DOCTOR_HOST_SUFFIXES) {
    if (!h.endsWith(suffix)) continue;
    const sub = h.slice(0, -suffix.length);
    if (!sub || sub.includes('.') || sub === 'www' || sub === 'app') return null;
    return sub;
  }

  return null;
}

export function isPublicDoctorHost(host: string): boolean {
  const h = normalizeHost(host);
  if (isPlatformAppHost(h)) return false;
  if (getDoctorSubdomain(h)) return true;
  // Custom domain: not a known platform host
  if (h.includes('.')) return true;
  return false;
}

export function platformDoctorHost(subdomain: string, host: string): string {
  const h = normalizeHost(host);
  if (h === 'localhost' || h === '127.0.0.1' || h.endsWith('.localhost')) {
    return `${subdomain}.doctorsite.localhost`;
  }
  if (h === 'doctorpages.site' || h.endsWith('.doctorpages.site') || h.endsWith('.promiseschool.app')) {
    return `${subdomain}.doctorpages.site`;
  }
  return `${subdomain}.doctorsite.app`;
}
