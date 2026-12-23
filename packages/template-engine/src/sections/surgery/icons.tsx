import type { ReactNode } from 'react';

type SurgeryKind =
  | 'gallstone' | 'appendix' | 'hernia' | 'piles' | 'thyroid' | 'breast' | 'lump' | 'bowel' | 'wound' | 'report' | 'keyhole' | 'scalpel';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, SurgeryKind]> = [
  [/gall|cholecyst|\bbile\b|biliary|পিত্ত/i, 'gallstone'],
  [/append|অ্যাপেন|এপেন/i, 'appendix'],
  [/hernia|hydrocele|হার্নি|হাইড্রোসিল/i, 'hernia'],
  [/\bpiles?\b|ha?emorrh|fissure|fistula|\brect|\banal\b|procto|পাইলস|অর্শ|ফিশার|ফিস্টুলা|মলদ্বার/i, 'piles'],
  [/thyroid|goit|থাইর|গলগণ্ড/i, 'thyroid'],
  [/breast|mastec|স্তন|ব্রেস্ট/i, 'breast'],
  [/stomach|gastr|bowel|colon|colorect|endoscop|intestin|abdom|পাকস্থলী|অন্ত্র|কোলন|এন্ডোস্কোপি|পেট/i, 'bowel'],
  [/lump|cyst|lipoma|abscess|biops|tumou?r|cancer|swelling|চাকা|সিস্ট|ফোঁ|টিউমার|ক্যান্সার|ক্যানসার/i, 'lump'],
  [/wound|dressing|burn|ulcer|stitch|sutur|ক্ষত|ড্রেসিং|পোড|সেলাই/i, 'wound'],
  [/report|opinion|follow|review|post-?op|recover|রিপোর্ট|মতামত|ফলো|অপারেশনের পর/i, 'report'],
  [/lapar|keyhole|minimal|ল্যাপার|ফুটো/i, 'keyhole'],
];

export function surgeryKind(name: string): SurgeryKind {
  return RULES.find(([test]) => test.test(name))?.[1] ?? 'scalpel';
}

const ART: Record<SurgeryKind, ReactNode> = {
  // a pear-shaped gallbladder with its duct and three stones
  gallstone: (
    <>
      <path d="M31 4C31 9 28 11 25 14C16 17 9 24 9 32.5A11.5 11.5 0 0 0 32 33C32.5 26 30 21 30.5 17C31.5 13 36 12 38 16V24" />
      <circle className="hot" cx="17.5" cy="34.5" r="3.4" />
      <circle className="hot" cx="25" cy="36.5" r="2.6" />
      <circle className="hot" cx="22.5" cy="29.2" r="2.1" />
    </>
  ),
  // the first part of the large bowel, with the appendix below it
  appendix: (
    <>
      <path d="M15 5V11C11.5 12.5 11.5 17 15 18.5C11.5 20 11.5 25 15 26.5C12 31 16 36 21.5 35M33 5V11C36.5 12.5 36.5 17 33 18.5M33 27C36 30 33 35 28 35M44 18.5H33M44 27H33" />
      <path className="hot" pathLength={1} d="M21.5 35C21 40 24 44.5 29 44.5C32 44.5 33.5 42.3 32.2 40.3C31 38.6 28 39 28 35" />
    </>
  ),
  // the lower abdomen with a soft swelling at the groin
  hernia: (
    <>
      <path d="M11 4C11 12 7 17 7 25C7 33 9 38 9 44M37 4C37 12 41 17 41 25C41 33 39 38 39 44M9.5 29C13 34 19 38 22 44M38.5 29C35 34 29 38 26 44M24 16V18.5" />
      <circle className="hot" cx="32" cy="30" r="4.6" />
      <path className="hot" pathLength={1} d="M24.4 26A9.4 9.4 0 0 1 32 21.4" />
    </>
  ),
  // the last part of the bowel with two small cushions at its end
  piles: (
    <>
      <path d="M14 4V13C14 18 9 20 9 26C9 32 15 33 17 38V44M34 4V13C34 18 39 20 39 26C39 32 33 33 31 38V44M4 44H17M31 44H44" />
      <path className="hot" pathLength={1} d="M17 32.5C22.5 32.5 23.5 40 17 41" />
      <path className="hot" pathLength={1} d="M31 32.5C25.5 32.5 24.5 40 31 41" />
    </>
  ),
  thyroid: (
    <>
      <path d="M14 4V15C14 21 6 22 4 28V44M34 4V15C34 21 42 22 44 28V44M21 14V8M27 14V8M21 40V36M27 40V36" />
      <path className="hot" pathLength={1} d="M24 25.5C21 25.5 21.5 18 17.5 18C13.5 18 13 33 18 33C21.5 33 21 30 24 30C27 30 26.5 33 30 33C35 33 34.5 18 30.5 18C26.5 18 27 25.5 24 25.5Z" />
    </>
  ),
  // the awareness ribbon
  breast: (
    <>
      <path d="M15 43L30.5 16.5C33 11.5 30 5 24 5C18 5 15 11.5 17.5 16.5L33 43L38 38L28.5 22.5M19.5 22.5L10 38L15 43" />
      <path className="hot" pathLength={1} d="M19.8 13.5C21.8 11.8 26.2 11.8 28.2 13.5" />
    </>
  ),
  // a lump under the skin
  lump: (
    <>
      <path d="M4 20H12C17 20 18 13 24 13S31 20 36 20H44M4 40H44M4 33C10 33 11 36 16 36M32 36C37 36 38 33 44 33" />
      <circle className="hot" cx="24" cy="25" r="6.4" />
    </>
  ),
  bowel: (
    <>
      <path d="M18 4V12C18 16 14 17 11 21C5 29 9 42 21 43C33 44 42 35 41 23C40.4 15 33 11 28 15C26 16.6 25 16 25 13V4" />
      <path className="hot" pathLength={1} d="M15 28C19 25 22 31 26 28S32 25 35 27" />
    </>
  ),
  // an adhesive plaster with its pad
  wound: (
    <g transform="rotate(-45 24 24)">
      <path d="M12 15H36A9 9 0 0 1 36 33H12A9 9 0 0 1 12 15ZM16.5 15V33M31.5 15V33M9 21V21.1M9 27V27.1M39 21V21.1M39 27V27.1" />
      <path className="hot" pathLength={1} d="M20 24H28M24 20V28" />
    </g>
  ),
  report: (
    <>
      <path d="M17 7H11V44H37V7H31M17 4H31V11H17ZM17 20H31M17 27H24" />
      <path className="hot" pathLength={1} d="M20 35.5L23.5 38.5L30 31.5" />
    </>
  ),
  // a slim camera passing through a small port in the skin, with its light
  keyhole: (
    <>
      <path d="M20 4H28V12H20ZM28 7H34C36.5 7 38 5.5 38 3M24 12V19M16 19H32L28.5 25H19.5ZM21.5 25V34H26.5V25M3 30C8 27.5 14 27 21.5 27M26.5 27C34 27 40 27.5 45 30" />
      <path className="hot" pathLength={1} d="M20.5 37L15 45M24 38V45M27.5 37L33 45" />
    </>
  ),
  scalpel: (
    <>
      <path d="M22 21L27 26L10.5 42.5A3.5 3.5 0 0 1 5.5 37.5ZM12.5 35.5L15 38" />
      <path className="hot" pathLength={1} d="M22 21L34 8C37 5 40.5 4 43 4C43 13 38 22 27 26Z" />
    </>
  ),
};

export function SurgeryIcon({ name }: { name: string }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[surgeryKind(name)]}
    </svg>
  );
}

/** Header logo: a scalpel. */
export function SurgeryMark() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M10.5 10.5L16 5C17.6 3.4 19.4 3 21 3C21 7.5 18.4 11.6 13.5 13.5ZM10.5 10.5L13.5 13.5L6 21L3 18Z" />
    </svg>
  );
}
