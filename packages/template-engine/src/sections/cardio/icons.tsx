import type { ReactNode } from 'react';

export type CardioKind =
  | 'ecg' | 'echo' | 'pressure' | 'failure' | 'vessel' | 'valve' | 'device' | 'shield' | 'lipid' | 'report' | 'heart';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, CardioKind]> = [
  [/pacemaker|device|\bicd\b|\bcrt\b|পেসমেকার/i, 'device'],
  [/valv|mitral|aortic|murmur|ভাল[ভ্]/i, 'valve'],
  [/echo|ultraso|ইকো/i, 'echo'],
  [/\becg\b|\bekg\b|holter|rhythm|arrhythm|palpit|\bett\b|stress test|ইসিজি|হল্টার|ছন্দ/i, 'ecg'],
  [/pressure|hypertens|রক্তচাপ/i, 'pressure'],
  [/failure|cardiomyopath|ফেইলিউর|বিকল/i, 'failure'],
  [/angio|stent|\bpci\b|coronary|arter|bypass|chest pain|এনজিও|অ্যানজিও|স্টেন্ট|ধমনি|রিং/i, 'vessel'],
  [/cholest|lipid|diabet|কোলেস্টেরল/i, 'lipid'],
  [/prevent|risk|check|screen|প্রতিরোধ|ঝুঁকি/i, 'shield'],
  [/report|opinion|follow|review|রিপোর্ট|মতামত|ফলো/i, 'report'],
];

export function cardioKind(name: string): CardioKind {
  return RULES.find(([test]) => test.test(name))?.[1] ?? 'heart';
}

const HEART = 'M24 41C11 31.5 6 25 6 17.7A9.6 9.6 0 0 1 24 13.2A9.6 9.6 0 0 1 42 17.7C42 25 37 31.5 24 41Z';

const ART: Record<CardioKind, ReactNode> = {
  heart: (
    <>
      <path d={HEART} />
      <path className="hot" pathLength={1} d="M13 18.5a4.5 4.5 0 0 1 4.5-4.5" />
    </>
  ),
  ecg: (
    <>
      <path d="M8.4 26C6.8 23.2 6 20.6 6 17.7A9.6 9.6 0 0 1 24 13.2A9.6 9.6 0 0 1 42 17.7C42 20.6 41.2 23.2 39.6 26M14 33C17 36 20.3 38.4 24 41C27.7 38.4 31 36 34 33" />
      <path className="hot" pathLength={1} d="M3 29.5H16L19 24.5L23.5 36L28 20L31 29.5H45" />
    </>
  ),
  echo: (
    <>
      <path d="M20 4h8v6l-2 4h-4l-2-4Z" />
      <path d="M22.5 17L7 38.5C17 45.5 31 45.5 41 38.5L25.5 17" />
      <path className="hot" pathLength={1} d="M18.4 27a11 11 0 0 0 11.2 0" />
      <path className="hot" pathLength={1} d="M14.2 32.8a18.5 18.5 0 0 0 19.6 0" />
    </>
  ),
  pressure: (
    <>
      <circle cx="19" cy="18" r="13" />
      <path d="M19 31v5.5a6 6 0 0 0 12 0V34M10.5 18H12M19 9.5V11M27.5 18H26" />
      <path d="M31 34c-4.5-2-5.5-12 1.5-13.5S44 27 40 32c-2 2.5-6 3-9 2Z" />
      <path className="hot needle" d="M19 18l5-5.5" />
      <circle className="hot-fill" cx="19" cy="18" r="1.8" />
    </>
  ),
  failure: (
    <>
      <path d={HEART} />
      <path className="hot" pathLength={1} d="M8 23c2.7-2.6 5.3-2.6 8 0s5.3 2.6 8 0 5.3-2.6 8 0 5.3 2.6 8 0" />
      <path className="hot" pathLength={1} d="M13.5 30.5c1.8-1.6 3.5-1.6 5.3 0s3.5 1.6 5.2 0 3.5-1.6 5.3 0 3.4 1.6 5.2 0" />
    </>
  ),
  vessel: (
    <>
      <path d="M16 4v11c0 5-9 8-9 18v11M32 4v11c0 5 9 8 9 18v11M16.5 44V34c0-5 7.5-5.5 7.5-10 0 4.5 7.5 5 7.5 10v10" />
      <path className="hot" pathLength={1} d="M18 5l12 5-12 5 12 5M30 5l-12 5 12 5-12 5" />
    </>
  ),
  valve: (
    <>
      <circle cx="24" cy="24" r="19" />
      <circle cx="24" cy="24" r="14.5" />
      <path className="hot" pathLength={1} d="M24 24V9.5M24 24L11.5 31.3M24 24L36.5 31.3" />
    </>
  ),
  device: (
    <>
      <path d="M8 12a7 7 0 0 1 7-7h9a7 7 0 0 1 7 7v5a9 9 0 0 1-9 9h-5a9 9 0 0 1-9-9ZM14 12h11" />
      <path className="hot" pathLength={1} d="M31 11c9 0 11 6 8 13s-9 5-9 11 5 6 8 7" />
      <circle className="hot-fill" cx="39.5" cy="42.5" r="2.3" />
    </>
  ),
  shield: (
    <>
      <path d="M24 4l16 6v12c0 10.5-6.5 18-16 22C14.5 40 8 32.5 8 22V10Z" />
      <path className="hot" pathLength={1} d="M24 32.5c-6-4.3-8.3-7.3-8.3-10.7A4.4 4.4 0 0 1 24 19.7a4.4 4.4 0 0 1 8.3 2.1c0 3.4-2.3 6.4-8.3 10.7Z" />
    </>
  ),
  lipid: (
    <>
      <path d="M24 5c8 10 12.5 16.5 12.5 24a12.5 12.5 0 0 1-25 0C11.5 21.5 16 15 24 5Z" />
      <path className="hot" pathLength={1} d="M17.5 29a6.5 6.5 0 0 0 6.5 6.5" />
    </>
  ),
  report: (
    <>
      <path d="M17 7h-6v37h26V7h-6M17 4h14v7H17ZM17 36h9" />
      <path className="hot" pathLength={1} d="M15 25h5l2-5 4 10 2.5-5H33" />
    </>
  ),
};

export function CardioIcon({ name, kind }: { name?: string; kind?: CardioKind }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[kind ?? cardioKind(name ?? '')]}
    </svg>
  );
}
