import type { NextConfig } from 'next';

const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1')
      .origin;
  } catch {
    return 'http://localhost:4000';
  }
})();

const prescriptionsOrigin = process.env.PRESCRIPTIONS_WEB_ORIGIN
  ? new URL(process.env.PRESCRIPTIONS_WEB_ORIGIN).origin
  : '';

const apiOrigins = [
  apiOrigin,
  'http://localhost:4000',
  'http://127.0.0.1:4000',
  'http://193.187.129.235:4000',
  'http://doctorsite.promiseschool.app',
  'https://doctorsite.promiseschool.app',
  'http://doctorpages.promiseschool.app',
  'https://doctorpages.promiseschool.app',
  'http://doctorpages.site',
  'https://doctorpages.site',
  'https://www.doctorpages.site',
].join(' ');

const nextConfig: NextConfig = {
  distDir: process.env.PRESCRIPTIONS_LOCAL_PREVIEW === '1' ? '.next-prescriptions-preview' : '.next',
  transpilePackages: [
    '@doctorsite/template-engine',
    '@doctorsite/types',
    '@doctorsite/validation',
  ],
  poweredByHeader: false,
  allowedDevOrigins: [
    '*.doctorsite.localhost',
    'doctorsite.promiseschool.app',
    'doctorpages.promiseschool.app',
    'doctorpages.site',
    '*.doctorpages.site',
  ],
  images: {
    formats: ['image/webp'],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: `camera=(), microphone=(${prescriptionsOrigin ? ' + prescriptionsOrigin + ' : ''}), geolocation=()`,
          },
          {
            key: 'Content-Security-Policy',
            value:
              `default-src 'self'; img-src 'self' data: https: ${apiOrigins} https://www.google-analytics.com https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://www.googletagmanager.com https://www.google-analytics.com; connect-src 'self' ${apiOrigins} https://challenges.cloudflare.com https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://www.googletagmanager.com ws://localhost:3000 ws://127.0.0.1:3000; font-src 'self' data:; frame-src 'self' ${prescriptionsOrigin} https://challenges.cloudflare.com https://www.google.com https://maps.google.com https://www.youtube-nocookie.com https://www.youtube.com; frame-ancestors 'self'; base-uri 'self'; form-action 'self'`,
          },
        ],
      },
      {
        source: '/templates/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
