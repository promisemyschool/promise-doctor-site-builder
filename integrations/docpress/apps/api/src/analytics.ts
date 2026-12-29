import { createHash } from 'node:crypto';

/**
 * GA4 Measurement Protocol, sent from the server so web and mobile are covered alike.
 * Only event names and coarse parameters: never patient data.
 */
export function track(doctorId: string, event: string, params: Record<string, string> = {}) {
  const { GA_MEASUREMENT_ID: id, GA_API_SECRET: secret } = process.env;
  if (!id || !secret) return;
  const client = createHash('sha256').update(`ga:${doctorId}`).digest('hex').slice(0, 32);
  void fetch(`https://www.google-analytics.com/mp/collect?measurement_id=${id}&api_secret=${secret}`, {
    method: 'POST',
    body: JSON.stringify({ client_id: client, non_personalized_ads: true, events: [{ name: event, params: { ...params, engagement_time_msec: 1 } }] }),
    signal: AbortSignal.timeout(5000),
  }).catch(() => {});
}
