import { trafficSource } from './traffic-source';

describe('trafficSource', () => {
  it('buckets referrers', () => {
    expect(trafficSource(undefined)).toBe('Direct');
    expect(trafficSource('https://www.google.com.bd/search?q=x')).toBe('Search');
    expect(trafficSource('https://l.facebook.com/l.php')).toBe('Facebook');
    expect(trafficSource('https://a.doctorpages.site/x', 'a.doctorpages.site')).toBe('Direct');
    expect(trafficSource('https://example.com')).toBe('Other sites');
  });
});
