/** Coarse bucket for where a visitor came from; no URLs are stored. */
export function trafficSource(referrer: string | undefined, ownHost = ''): string {
  if (!referrer) return 'Direct';
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return 'Direct';
  }
  if (ownHost && host === ownHost.toLowerCase().replace(/^www\./, '')) return 'Direct';
  if (/(^|\.)google\./.test(host) || /(^|\.)bing\.com$/.test(host)) return 'Search';
  if (/(^|\.)(facebook|fb|instagram)\.(com|me)$/.test(host)) return 'Facebook';
  if (/(^|\.)(whatsapp\.com|wa\.me)$/.test(host)) return 'WhatsApp';
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(host)) return 'YouTube';
  return 'Other sites';
}
