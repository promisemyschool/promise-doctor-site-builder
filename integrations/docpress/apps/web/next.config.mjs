import { fileURLToPath } from 'node:url';

/** @type {import('next').NextConfig} */
const desktop = process.env.DOCPRESS_DESKTOP === '1';
const crmOrigin = process.env.NEXT_PUBLIC_CRM_ORIGIN;
export default {
  // The desktop app carries the web app as one folder with only the files it needs.
  // It must not save page copies inside itself: that breaks the app's signature on a Mac.
  ...(desktop ? { output: 'standalone', experimental: { isrFlushToDisk: false }, distDir: '.next-desktop' } : {}),
  outputFileTracingRoot: fileURLToPath(new URL('../..', import.meta.url)),
  poweredByHeader: false,
  headers: async () => [{
    source: '/:path*',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      ...(crmOrigin
        ? [{ key: 'Content-Security-Policy', value: 'frame-ancestors ' + new URL(crmOrigin).origin }]
        : [{ key: 'X-Frame-Options', value: 'DENY' }]),
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'Permissions-Policy', value: 'microphone=(self), camera=(), geolocation=()' },
    ],
  }],
};
