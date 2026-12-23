import type { ReactNode } from 'react';

export type MedicineKind =
  | 'diabetes' | 'pressure' | 'fever' | 'stomach' | 'liver' | 'chest' | 'thyroid' | 'kidney' | 'heart' | 'blood'
  | 'joint' | 'head' | 'allergy' | 'vaccine' | 'weight' | 'chronic' | 'shield' | 'lab' | 'report' | 'consult';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, MedicineKind]> = [
  [/diabet|sugar|insulin|glucose|ডায়াবেটি|ডায়াবেটি|সুগার|ইনসুলিন/i, 'diabetes'],
  [/pressure|hypertens|রক্তচাপ|প্রেশার/i, 'pressure'],
  [/thyroid|hormon|goit|থাইরয়েড|থাইরয়েড|হরমোন/i, 'thyroid'],
  [/fever|infect|dengue|typhoid|malaria|জ্বর|সংক্রমণ|ডেঙ্গু|টাইফয়েড|টাইফয়েড/i, 'fever'],
  [/stomach|gastr|acid|ulcer|digest|bowel|abdom|পেট|গ্যাস্ট্রি|পাকস্থলি|হজম|আলসার/i, 'stomach'],
  [/liver|hepat|jaundice|লিভার|যকৃৎ|জন্ডিস|হেপাটাইটিস/i, 'liver'],
  [/chest|asthma|cough|breath|lung|copd|respir|pneumon|শ্বাস|হাঁপানি|কাশি|ফুসফুস|বক্ষ/i, 'chest'],
  [/kidney|renal|urin|কিডনি|প্রস্রাব/i, 'kidney'],
  [/heart|cardi|cholest|lipid|হৃদ|হার্ট|কোলেস্টেরল/i, 'heart'],
  [/an(a)?emia|blood|রক্ত/i, 'blood'],
  [/joint|arthrit|rheumat|back pain|gout|বাত|গিঁট|জয়েন্ট|জয়েন্ট|ব্যথা/i, 'joint'],
  [/headache|migraine|dizz|vertigo|stroke|মাথা|মাইগ্রেন|স্ট্রোক/i, 'head'],
  [/allerg|অ্যালার্জি|এলার্জি/i, 'allergy'],
  [/vaccin|immuni[sz]|injection|টিকা|ভ্যাকসিন/i, 'vaccine'],
  [/weight|obes|nutrition|diet|ওজন|পুষ্টি|খাদ্য/i, 'weight'],
  [/chronic|long.?term|medication|elderly|দীর্ঘমেয়াদি|দীর্ঘমেয়াদি|বয়স্ক|বয়স্ক|ওষুধ/i, 'chronic'],
  [/prevent|check.?up|screen|প্রতিরোধ|চেকআপ|স্ক্রিনিং/i, 'shield'],
  [/diagnos|\btests?\b|laborator|রোগনির্ণয়|রোগনির্ণয়|রোগ নির্ণয়|রোগ নির্ণয়|পরীক্ষা/i, 'lab'],
  [/report|opinion|follow|review|রিপোর্ট|মতামত|ফলো/i, 'report'],
];

export function medicineKind(name: string): MedicineKind {
  return RULES.find(([test]) => test.test(name))?.[1] ?? 'consult';
}

const ART: Record<MedicineKind, ReactNode> = {
  diabetes: (
    <>
      <path d="M12 21V11a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v26a6 6 0 0 1-6 6H18a6 6 0 0 1-3-.8M17 11h14v11H17ZM21 36h6" />
      <path className="hot" d="M10 25c3.6 4.4 5.5 7.2 5.5 10a5.5 5.5 0 0 1-11 0c0-2.8 1.9-5.6 5.5-10Z" />
    </>
  ),
  pressure: (
    <>
      <circle cx="29" cy="18" r="14" />
      <path d="M29 32v3a7 7 0 0 1-12 5M29 8v2.5M19 18h2.5M39 18h-2.5M22 11l1.7 1.7" />
      <path d="M17 36c-3-4-12-4-13 1s8 9 13 5c1.5-1.5 1.5-4 0-6Z" />
      <path className="hot" d="M29 18l6-7M29 18h.01" />
    </>
  ),
  fever: (
    <>
      <path d="M17 29V9a5 5 0 0 1 10 0v20a9 9 0 1 1-10 0ZM32 10h6M32 17h4M32 24h6" />
      <path className="hot" d="M22 17v16" />
      <circle className="hot" cx="22" cy="36.5" r="3.5" />
    </>
  ),
  stomach: (
    <>
      <path d="M19 4c0 6 1 11 5 11 3 0 4-5 10-5 6 0 9 6 9 13 0 11-8 19-18 19-5 0-8-2-10-2-3 0-4 2-4 5M12 4c0 9 1 16 7 19 3 1.5 4 4 2 6-1.5 1.5-4 1.5-7 1.5-6 0-9 5-9 13" />
      <path className="hot" d="M26 31c3 0 5-1.5 6-4M27 24.500c2.5 0 4-1 5-3" />
    </>
  ),
  liver: (
    <>
      <path d="M5 18c3-7 11-9 20-8 7 .8 13 1 17 3 2 1 2 4 0 6-5 4-11 6-16 11-4 4-8 9-14 8C5 37 3 26 5 18Z" />
      <path className="hot" d="M27 10.500c-1 6-3 10-6 14M12 19c2-2 4-3 7-3" />
    </>
  ),
  chest: (
    <>
      <path d="M19 16c-2-4-6-3-9 2C6 25 5 33 6 40c.4 2 2 2.5 4 1.5 3-1.5 6-2 8-3 1.5-.8 2-2 2-4V19M29 16c2-4 6-3 9 2 4 7 5 15 4 22-.4 2-2 2.5-4 1.5-3-1.5-6-2-8-3-1.5-.8-2-2-2-4V19" />
      <path className="hot" d="M24 5v13c0 3-2 5-4 6.500M24 18c0 3 2 5 4 6.500M24 9h.01" />
    </>
  ),
  thyroid: (
    <>
      <path d="M17 4c0 7-2 11-11 13M31 4c0 7 2 11 11 13M20 44v-7M28 44v-7M20 41h8" />
      <path className="hot" d="M24 27c-3 0-4-8-8-8-5 0-6 17 0 18 5 .8 4-5 8-5s3 5.8 8 5c6-1 5-18 0-18-4 0-5 8-8 8Z" />
    </>
  ),
  kidney: (
    <>
      <path d="M16 7C8 7 4 14 5 23c.7 7 4 13 9 13 4 0 6-3 5-7-.6-2.6-1.5-4-1.5-6s1-3.5 2-6C21 12 20.5 7 16 7ZM32 7c8 0 12 7 11 16-.7 7-4 13-9 13-4 0-6-3-5-7 .6-2.6 1.5-4 1.5-6s-1-3.5-2-6C27 12 27.5 7 32 7Z" />
      <path className="hot" d="M17.5 23c4 0 4 4 4 9v12M30.5 23c-4 0-4 4-4 9v12" />
    </>
  ),
  heart: (
    <>
      <path d="M24 41C11 31.5 6 25 6 17.700A9.6 9.6 0 0 1 24 13.200a9.6 9.6 0 0 1 18 4.500C42 25 37 31.5 24 41Z" />
      <path className="hot" d="M24 19v11M18.5 24.500h11" />
    </>
  ),
  blood: (
    <>
      <path d="M16 5h16M18 5v31a6 6 0 0 0 12 0V5M18 14h4M18 20h4" />
      <path className="hot" d="M18 25h12M22 31v5M26 31v3" />
    </>
  ),
  joint: (
    <>
      <path d="M15 4v10c0 3-4 4-4 8 0 3 3 4 6 3.5 3-.5 4-.5 7 0 4 .5 6-1 6-4 0-4-3-4-3-7.500V4M16 44V35c0-2-3-2-3-4M27 44V35c0-2 3-2 3-4" />
      <path className="hot" d="M35 20c3 5 3 11 0 16M40 17c4.5 7 4.5 15 0 22" />
    </>
  ),
  head: (
    <>
      <path d="M17 44v-7h-5c-2.5 0-3.5-1.5-3.5-4v-4L5 27.500l4-7C9 11 15 5 24 5c10 0 17 7 17 16 0 6-3 9-5 12-1.5 2.5-1.5 6-1.5 11" />
      <path className="hot" d="M26 12l-5 8h7l-5 8" />
    </>
  ),
  allergy: (
    <>
      <circle cx="24" cy="18" r="4.5" />
      <path d="M24 13.500c-5-9 5-9 0 0c5-9 13-3 4.3 3.200c9.7-2.7 9.7 7.3-.6 3.800c7.5 6.5-2 12-3.7 2c-1.7 10-11.2 4.5-3.7-2c-10.3 3.5-10.3-6.5-.6-3.800C11 10.5 19 4.5 24 13.500M24 32v12" />
      <path className="hot" d="M8 32h.01M13 38h.01M37 33h.01M41 27h.01M34 40h.01" />
    </>
  ),
  vaccine: (
    <>
      <g transform="rotate(-45 24 24)">
        <path d="M13 17h21v14H13ZM34 12v24M34 24h9M43 18v12M13 24H1" />
        <path className="hot" d="M18 17v5M23 17v5M28 17v5" />
      </g>
    </>
  ),
  weight: (
    <>
      <path d="M10 7h28a4 4 0 0 1 4 4v26a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V11a4 4 0 0 1 4-4ZM13 22a11.5 11.5 0 0 1 22 0Z" />
      <path className="hot" d="M24 22l4-6" />
    </>
  ),
  chronic: (
    <>
      <path d="M42 22V13a4 4 0 0 0-4-4H10a4 4 0 0 0-4 4v24a4 4 0 0 0 4 4h11M6 18h36M15 5v8M33 5v8M13 25h.01M21 25h.01M13 32h.01" />
      <path className="hot" d="M27 37l9-9a5 5 0 0 1 7 7l-9 9a5 5 0 0 1-7-7ZM31.5 32.500l7 7" />
    </>
  ),
  shield: (
    <>
      <path d="M24 4l16 6v12c0 10.5-6.5 18-16 22C14.5 40 8 32.5 8 22V10Z" />
      <path className="hot" d="M16.5 24l5.5 5.5 10-11" />
    </>
  ),
  lab: (
    <>
      <path d="M9 43h30M14 37h13M27 11c9 2 13 9 12 17-.6 5-3 9-7 15" />
      <path d="M16.5 8.500l7-3.5 9 18-7 3.500ZM18 5.500l3-1.5" />
      <path className="hot" d="M26 27.500l2 4 4-2-2-4M12 32h17" />
    </>
  ),
  report: (
    <>
      <path d="M17 7h-6v37h26V7h-6M17 4h14v7H17Z" />
      <path className="hot" d="M17 20h14M17 27h14M17 34h8" />
    </>
  ),
  consult: (
    <>
      <path d="M12 5H8v11a9 9 0 0 0 18 0V5h-4M17 25v7a10 10 0 0 0 20 0v-5" />
      <circle className="hot" cx="37" cy="22" r="5" />
    </>
  ),
};

export function MedicineIcon({ name }: { name: string }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[medicineKind(name)]}
    </svg>
  );
}
