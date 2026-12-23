import type { ReactNode } from 'react';

export type GeneralKind =
  | 'family' | 'fever' | 'child' | 'chronic' | 'vaccine' | 'injury' | 'check' | 'report'
  | 'women' | 'elder' | 'home' | 'stomach' | 'cough' | 'skin' | 'visit';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, GeneralKind]> = [
  [/vaccin|immuni|injection|টিকা|ভ্যাকসিন|ইনজেকশন/i, 'vaccine'],
  [/home visit|house call|হোম ভিজিট|বাড়িতে|বাসায়/i, 'home'],
  [/injur|wound|dressing|burn|stitch|first aid|minor (surg|proc)|আঘাত|ড্রেসিং|ক্ষত|কাটা|পোড়া|সেলাই/i, 'injury'],
  [/child|infant|baby|p(a)?ediatric|শিশু|বাচ্চা/i, 'child'],
  [/elder|geriatr|senior|old age|বয়স্ক|প্রবীণ/i, 'elder'],
  [/wom[ae]n|pregnan|antenatal|maternal|নারী|মহিলা|গর্ভ|প্রসব/i, 'women'],
  [/famil|পরিবার|পারিবারিক/i, 'family'],
  [/chronic|diabet|pressure|hypertens|asthma|thyroid|long[- ]term|দীর্ঘমেয়াদি|ডায়াবেটিস|রক্তচাপ|হাঁপানি|থাইরয়েড/i, 'chronic'],
  [/cough|cold|flu\b|throat|respir|breath|কাশি|সর্দি|গলা|শ্বাস/i, 'cough'],
  [/fever|infect|dengue|typhoid|জ্বর|সংক্রমণ|ডেঙ্গু|টাইফয়েড/i, 'fever'],
  [/stomach|gastri|digest|acidity|diarrh|abdom|পেট|গ্যাস্ট্রিক|হজম|ডায়রিয়া/i, 'stomach'],
  [/skin|allerg|rash|ত্বক|চর্ম|অ্যালার্জি|এলার্জি/i, 'skin'],
  [/report|opinion|referral|certificate|রিপোর্ট|মতামত|রেফার|সনদ/i, 'report'],
  [/check|prevent|screen|চেকআপ|প্রতিরোধ|স্ক্রিনিং|পরীক্ষা/i, 'check'],
];

export function generalKind(name: string): GeneralKind {
  return RULES.find(([test]) => test.test(name))?.[1] ?? 'visit';
}

const ART: Record<GeneralKind, ReactNode> = {
  family: (
    <>
      <circle cx="14" cy="13" r="5.5" />
      <circle cx="34" cy="13" r="5.5" />
      <path d="M4 42V31a9 9 0 0 1 9-9h2c3 0 5.4 1.2 7 3.200M44 42V31a9 9 0 0 0-9-9h-2c-3 0-5.4 1.2-7 3.2" />
      <circle className="hot" cx="24" cy="29.5" r="4" />
      <path className="hot" d="M16.5 43v-1.500a5.5 5.5 0 0 1 5.5-5.500h4a5.5 5.5 0 0 1 5.5 5.500V43" />
    </>
  ),
  fever: (
    <>
      <path d="M18 27V9a5 5 0 0 1 10 0v18a10 10 0 1 1-10 0Z" />
      <path className="hot" d="M23 31V15" />
      <circle className="hot-fill" cx="23" cy="35.5" r="4.5" />
      <path d="M34 10h7M34 17h5M34 24h7" />
    </>
  ),
  child: (
    <>
      <circle cx="24" cy="19" r="13" />
      <path className="hot" d="M24 6c-1.5 3 .5 5.5 3 4.500M19 24c2.8 3 7.2 3 10 0" />
      <path d="M18.5 18v1M29.5 18v1M12 42c1.5-5.5 6-8 12-8s10.5 2.5 12 8" />
    </>
  ),
  chronic: (
    <>
      <path d="M6 14h22v18H6zM11 14v18M28 27c6 0 5 13-2 13H15a4 4 0 0 1-4-4v-4" />
      <circle cx="37" cy="15" r="8" />
      <path className="hot" d="M37 15l3.5-4M16 23h7" />
    </>
  ),
  vaccine: (
    <>
      <path d="M31 5l12 12M37 11l-6 6M19 13l16 16M31 17L17 31M23 17L9 31v8h8l14-14M13 35l-8 8" />
      <path className="hot" d="M17 23l3.5 3.500M13 27l3.5 3.5" />
    </>
  ),
  injury: (
    <>
      <path d="M8.5 27.500l19-19a8.5 8.5 0 0 1 12 12l-19 19a8.5 8.5 0 0 1-12-12Z" />
      <path d="M17.5 18.500l12 12" />
      <path className="hot" d="M24 20v8M20 24h8" />
    </>
  ),
  check: (
    <>
      <path d="M17 8h-6v36h26V8h-6M17 4h14v8H17Z" />
      <path className="hot" d="M16.5 21l2.5 2.5 4-5M16.5 33l2.5 2.5 4-5" />
      <path d="M27 22h5M27 34h5" />
    </>
  ),
  report: (
    <>
      <path d="M11 4h18l9 9v31H11ZM29 4v9h9" />
      <path className="hot" d="M24.5 19v10M19.5 24h10" />
      <path d="M17 36h15" />
    </>
  ),
  women: (
    <>
      <circle cx="21" cy="10" r="6" />
      <path d="M17 19c-3 1-5 4-5 8v8h5v9M25 19c1.5 1 2.5 3 2.5 5C33 25 36 28 36 32s-4 7-9 7v5" />
      <circle className="hot" cx="28" cy="31.5" r="3" />
    </>
  ),
  elder: (
    <>
      <circle cx="20" cy="10" r="6" />
      <path d="M12 44V28a8 8 0 0 1 16 0v3h7M22 44V33" />
      <path className="hot" d="M35 44V28.500a3.5 3.5 0 0 1 7 0" />
    </>
  ),
  home: (
    <>
      <path d="M5 23L24 6l19 17M10 19v24h28V19" />
      <path className="hot" d="M24 23v12M18 29h12" />
    </>
  ),
  stomach: (
    <>
      <path d="M17 4v8c0 5-8 7-8 18 0 8 6 13 14 13 10 0 17-7 17-17 0-7-4-12-9-12-4 0-6 2-6 5" />
      <path d="M25 4v13M9 34c-3 0-4 3-4 8" />
      <path className="hot" d="M16 29c3-2.5 6-2.5 9 0s5 2.5 8 0" />
    </>
  ),
  cough: (
    <>
      <path d="M10 44v-7c-4-3-6-8-6-13C4 14 11 6 20 6c8 0 13 5 13 13l4 7-4 2v3c0 3-2 5-5 5h-3v8" />
      <path className="hot" d="M38 32l5 2M38 27h6M37 37l4 4" />
    </>
  ),
  skin: (
    <>
      <path d="M5 16c6-4 12 4 19 0s13-4 19 0M5 16v26h38V16" />
      <path className="hot" d="M5 28c6-4 12 4 19 0s13-4 19 0" />
      <circle className="hot-fill" cx="16" cy="36" r="1.8" />
      <circle className="hot-fill" cx="31" cy="35" r="1.8" />
    </>
  ),
  visit: (
    <>
      <path d="M12 6H8v11a9 9 0 0 0 18 0V6h-4M17 26v6a10 10 0 0 0 20 0v-5" />
      <circle className="hot" cx="37" cy="22" r="5" />
    </>
  ),
};

export function GeneralIcon({ name }: { name: string }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[generalKind(name)]}
    </svg>
  );
}
