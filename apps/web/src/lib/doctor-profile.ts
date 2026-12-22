export type DoctorProfileWebsite = {
  id: string;
  status?: string | null;
  subdomain?: string | null;
  customDomain?: string | null;
};

export function isWebsitePublished(status?: string | null) {
  return status === 'published' || status === 'PUBLISHED';
}

export function resolveDoctorProfileHref(website: DoctorProfileWebsite) {
  const previewHref = `/preview/${website.id}`;
  if (!isWebsitePublished(website.status)) return previewHref;

  if (website.customDomain) {
    return `https://${website.customDomain.replace(/^https?:\/\//, '')}`;
  }

  if (!website.subdomain) return previewHref;

  if (typeof window === 'undefined') {
    return `http://${website.subdomain}.doctorsite.localhost:3000`;
  }

  const host = window.location.hostname;
  const port = window.location.port;
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost')) {
    return `http://${website.subdomain}.doctorsite.localhost${port ? `:${port}` : ''}`;
  }
  if (
    host === 'doctorpages.site' ||
    host.endsWith('.doctorpages.site') ||
    host === 'doctorpages.promiseschool.app' ||
    host === 'www.doctorpages.promiseschool.app'
  ) {
    return `${window.location.protocol}//${website.subdomain}.doctorpages.site`;
  }
  if (host === 'doctorsite.app' || host.endsWith('.doctorsite.app')) {
    return `https://${website.subdomain}.doctorsite.app`;
  }
  if (host === 'doctorsite.promiseschool.app' || host.endsWith('.doctorsite.promiseschool.app')) {
    return `https://${website.subdomain}.doctorpages.site`;
  }
  return `${window.location.origin}${previewHref}`;
}
