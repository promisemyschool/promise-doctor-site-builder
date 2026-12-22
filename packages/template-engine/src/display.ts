/** True when a social link points at someone's page, not just the platform's home page. */
export function isProfileUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    if (!/^https?:$/.test(url.protocol)) return false;
    return url.pathname.replace(/\/+$/, '') !== '' || url.search !== '';
  } catch {
    return false;
  }
}

/** "20 Dec 2026" (Bangla digits for bn); anything unparseable is returned unchanged. */
export function formatPostDate(value: string, locale?: string | null): string {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  }).format(date);
}
