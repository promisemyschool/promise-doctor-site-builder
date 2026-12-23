import type { ReactNode } from 'react';

export type ChildKind =
  | 'vaccine' | 'growth' | 'development' | 'fever' | 'breathing' | 'nutrition' | 'newborn' | 'tummy' | 'skin' | 'report' | 'checkup';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, ChildKind]> = [
  [/vaccin|immuni[sz]|\bepi\b|টিকা|ভ্যাকসিন/i, 'vaccine'],
  [/newborn|neonat|jaundice|prematur|preterm|নবজাতক|জন্ডিস/i, 'newborn'],
  [/asthma|breath|cough|wheez|pneumon|respirat|nebuli|inhaler|\bcold\b|হাঁপানি|অ্যাজমা|শ্বাস|কাশি|নিউমোনিয়া|সর্দি/i, 'breathing'],
  [/diarrh|vomit|stomach|tummy|abdom|constipat|gastro|worm|ডায়রিয়া|বমি|পেট|কোষ্ঠকাঠিন্য|কৃমি/i, 'tummy'],
  [/fever|infect|dengue|typhoid|temperature|জ্বর|সংক্রমণ|ডেঙ্গু|টাইফয়েড/i, 'fever'],
  [/feed|nutrit|diet|food|lactat|an(a)?emi|appetite|পুষ্টি|খাবার|দুধ|রক্তশূন্যতা/i, 'nutrition'],
  [/growth|height|weight|বৃদ্ধি|উচ্চতা|ওজন/i, 'growth'],
  [/develop|milestone|autis|adhd|behavio|speech|বিকাশ|অটিজম|আচরণ/i, 'development'],
  [/skin|allerg|rash|eczema|ত্বক|চর্ম|অ্যালার্জি|এলার্জি/i, 'skin'],
  [/report|opinion|follow|online|রিপোর্ট|মতামত|ফলো/i, 'report'],
];

export function childKind(name: string): ChildKind {
  return RULES.find(([test]) => test.test(name))?.[1] ?? 'checkup';
}

const ART: Record<ChildKind, ReactNode> = {
  vaccine: (
    <>
      <path d="M30 5l13 13M36.5 11.5L31 17M23.5 11.5l13 13M26 14L11.5 28.5a3 3 0 0 0 0 4.2l3.8 3.8a3 3 0 0 0 4.2 0L34 22M13.4 34.6L4 44" />
      <path className="hot" d="M22 18.5l3.2 3.2M18.2 22.3l3.2 3.2M14.4 26.1l3.2 3.2" />
    </>
  ),
  growth: (
    <>
      <path d="M6 4h10v40H6ZM16 11h-4M16 18h-5.500M16 25h-4M16 32h-5.500M16 39h-4" />
      <circle cx="33" cy="20.5" r="5.5" />
      <path d="M33 26c-5 0-7 3.5-7 8.500V37h3v7h8v-7h3v-2.500c0-5-2-8.5-7-8.500Z" />
      <path className="hot" d="M20 11h23" />
    </>
  ),
  development: (
    <>
      <path d="M4.5 26h18v18h-18ZM25.5 26h18v18h-18ZM15 5h18v18H15Z" />
      <path className="hot" d="M20.5 18.500L24 9.500l3.5 9M21.7 15.500h4.600M10.5 31v8h3.300a2.2 2.2 0 0 0 0-4.400h-3.3 2.800a1.8 1.8 0 0 0 0-3.600ZM37.5 32.500a4 4 0 1 0 0 5" />
    </>
  ),
  fever: (
    <>
      <path d="M17 28.500V10a5 5 0 0 1 10 0v18.500a9 9 0 1 1-10 0Z" />
      <path d="M32 9h5M32 15h3.500M32 21h5" />
      <circle className="hot" cx="22" cy="36" r="4" />
      <path className="hot" d="M22 32V16" />
    </>
  ),
  breathing: (
    <>
      <path d="M24 5v13M24 18c0 4-4.5 4.5-6 7.500M24 18c0 4 4.5 4.5 6 7.5" />
      <path d="M19.5 14C12 13 5.5 24 5.5 35c0 6 3 8 7 6.5 4.5-1.7 7-3 7-8.500ZM28.5 14C36 13 42.5 24 42.5 35c0 6-3 8-7 6.5-4.5-1.7-7-3-7-8.500Z" />
      <path className="hot" d="M10.5 34c.3-4 1.5-7.5 3.5-10.500M37.5 34c-.3-4-1.5-7.5-3.5-10.5" />
    </>
  ),
  nutrition: (
    <>
      <path d="M5 25h38c0 9.5-5.5 15-12 17H17C10.5 40 5 34.5 5 25Z" />
      <path d="M29 25l9.5-15.5" />
      <path d="M37 11.800c-2.2-1.5-2.2-4.5-.6-6.700s4.4-3 6.2-1.8 1.9 4 .4 6.3-3.9 3.6-6 2.200Z" />
      <path className="hot" d="M13 19c-2-2.5 2-4.5 0-7M21 19c-2-2.5 2-4.5 0-7" />
    </>
  ),
  newborn: (
    <>
      <path d="M24 44C14 40 9.5 32 11 23.5 12.5 14 17 6 24 6s11.5 8 13 17.500C38.5 32 34 40 24 44Z" />
      <circle cx="24" cy="18.5" r="7.5" />
      <path d="M21.5 20.500c1.5 1.5 3.5 1.5 5 0" />
      <path className="hot" d="M11.5 28c8 1 15.5 5 19.5 12M36.7 28c-4.5.5-8.5 2-11.7 4.3" />
    </>
  ),
  tummy: (
    <>
      <path d="M17 4v8c0 4-9 6.5-9 17 0 9 6.5 15 15.5 15C33 44 41 37.5 41 27.500c0-6-4-10-9-10-4 0-6-2.5-6-6V4" />
      <path className="hot" d="M14.5 30c3-2.6 6-2.6 9 0s6 2.6 9 0" />
    </>
  ),
  skin: (
    <>
      <path d="M17 44c-1-6-9-9-9-20 0-3 4-3 4.5 0l1 4V9.500c0-3.4 5-3.4 5 0V22 7c0-3.4 5-3.4 5 0v15V9c0-3.4 5-3.4 5 0v14-9c0-3.3 5-3.3 5 0v16c0 6-2.5 9-3 14" />
      <path className="hot" d="M39 28v.01M42 34v.01M38.5 39v.01" />
      <circle className="hot" cx="23" cy="33" r="3" />
    </>
  ),
  report: (
    <>
      <path d="M17 7h-6v37h26V7h-6M17 4h14v7H17Z" />
      <path className="hot" d="M16 36c4-1 6-9 16-14" />
      <path d="M16 18v18h16" />
    </>
  ),
  checkup: (
    <>
      <path d="M12 5H8v10a9 9 0 0 0 18 0V5h-4M17 24v7a9.5 9.5 0 0 0 19 0v-3" />
      <circle cx="36" cy="22.5" r="5.5" />
      <path className="hot" d="M17 18.500c-3-2.1-4.3-3.6-4.3-5.200a2.2 2.2 0 0 1 4.3-.8 2.2 2.2 0 0 1 4.3.8c0 1.6-1.3 3.1-4.3 5.200Z" />
    </>
  ),
};

export function ChildIcon({ name }: { name: string }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[childKind(name)]}
    </svg>
  );
}

/** Header logo: a small teddy bear's face. */
export function TeddyMark() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M8.3 6.200A3 3 0 1 0 4.6 10M15.7 6.200A3 3 0 1 1 19.4 10" />
      <circle cx="12" cy="13" r="8" />
      <path d="M9 11.500v.01M15 11.500v.01M10 16c1.2 1 2.8 1 4 0" />
    </svg>
  );
}
