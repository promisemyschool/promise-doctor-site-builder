import type { ReactNode } from 'react';

export type GynecologyKind =
  | 'pregnancy' | 'ultrasound' | 'birth' | 'period' | 'pcos' | 'screening' | 'fertility' | 'planning' | 'vaccine' | 'breast' | 'surgery' | 'report' | 'womb';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, GynecologyKind]> = [
  [/contracep|family plan|birth control|birth spac|copper|\biucd?\b|\biud\b|গর্ভনিরোধ|জন্মনি|জন্মবিরতি|পরিবার পরিকল্পনা/i, 'planning'],
  [/ultraso|sonogra|\bscan|anomaly|\btvs\b|আল্ট্রা|সনোগ্রাফ|স্ক্যান/i, 'ultrasound'],
  [/vaccin|immuni|টিকা/i, 'vaccine'],
  [/breast|স্তন/i, 'breast'],
  [/screen|\bpap\b|smear|cervi|\bvia\b|\bhpv\b|colposcop|cancer|স্ক্রিনিং|ক্যান|প্যাপ|কলপোস্কোপ|ুমুখ/i, 'screening'],
  [/pcos|polycyst|ovarian|\bcyst|পিসিওএস|পলিসিস্টিক|সিস্ট|ডিম্বাশ/i, 'pcos'],
  [/fertil|\bivf\b|\biui\b|concept|conceiv|ovulat|বন্ধ্য|সন্তান ধারণ|গর্ভধারণ/i, 'fertility'],
  [/fibroid|hysterec|laparosc|surg|operation|prolapse|myom|ফাইব্র|টিউমার|অপারেশন|সার্জারি|ল্যাপারো/i, 'surgery'],
  [/antenatal|pregnan|obstetric|matern|গর্ভ|প্রসব ?-?পূর্ব|মাতৃ/i, 'pregnancy'],
  [/deliver|caesar|cesar|c-section|birth|labou?r\b|postnatal|newborn|প্রসব|সিজার|ডেলিভারি|নবজাতক/i, 'birth'],
  [/menstru|\bperiods?\b|bleed|menopaus|endometrio|মাসিক|রক্তস্রাব|রক্তক্ষরণ|মেনোপজ/i, 'period'],
  [/report|opinion|follow|review|রিপোর্ট|মতামত|ফলো/i, 'report'],
];

export function gynecologyKind(name: string): GynecologyKind {
  return RULES.find(([test]) => test.test(name))?.[1] ?? 'womb';
}

const WOMB = 'M24 13C30 13 34 14 34.5 18C35 24 30 28 28.5 33V41C28.5 43 19.5 43 19.5 41V33C18 28 13 24 13.5 18C14 14 18 13 24 13Z';
const TUBES = 'M14 16.5C10 10.5 4.5 11.5 4 16.5V19M34 16.5C38 10.5 43.5 11.5 44 16.5V19';

const ART: Record<GynecologyKind, ReactNode> = {
  womb: (
    <>
      <path d={WOMB} />
      <path d={TUBES} />
      <circle className="hot" cx="6.5" cy="23.5" r="3.2" />
      <circle className="hot" cx="41.5" cy="23.5" r="3.2" />
    </>
  ),
  pregnancy: (
    <>
      <circle cx="21" cy="9" r="5.5" />
      <path d="M17.5 18C11.5 23 12 30 13.5 35V44M24 18C27 20.5 26.5 22 29 23.5C38 27 37.5 38 28 40V44" />
      <path className="hot" pathLength={1} d="M26 36C22.5 33.6 21 32 21 29.9A2.6 2.6 0 0 1 26 29.2A2.6 2.6 0 0 1 31 29.9C31 32 29.5 33.6 26 36Z" />
    </>
  ),
  ultrasound: (
    <>
      <path d="M19 4H29L28 10H20Z" />
      <path d="M20 14L5 35C16 46 32 46 43 35L28 14Z" />
      <circle className="hot" cx="27.5" cy="25" r="4.3" />
      <path className="hot" pathLength={1} d="M23.5 27.5C17.5 29 16.5 36 22 37.5C26 38.5 28 35.5 31.5 34L31 37.5" />
    </>
  ),
  birth: (
    <>
      <path d="M24 4C33 4 38 11 37 20C36 31 31 44 24 44C17 44 12 31 11 20C10 11 15 4 24 4Z" />
      <path d="M12.5 27C20 27 28 31 33 36M35.5 27C31 27 27 28.5 24 30.5" />
      <circle className="hot" cx="24" cy="16" r="7.5" />
      <path className="hot" pathLength={1} d="M20 16q1.3 1.2 2.6 0M25.4 16q1.3 1.2 2.6 0" />
    </>
  ),
  period: (
    <>
      <path d="M10 9H38A4 4 0 0 1 42 13V38A4 4 0 0 1 38 42H10A4 4 0 0 1 6 38V13A4 4 0 0 1 10 9ZM6 17.5H42M15 5V12M33 5V12" />
      <path className="hot" pathLength={1} d="M24 22C27.5 26.5 29.5 29 29.5 32A5.5 5.5 0 0 1 18.5 32C18.5 29 20.5 26.5 24 22Z" />
    </>
  ),
  pcos: (
    <>
      <path d="M43 24C43 34 35 40 24 40C13 40 5 34 5 24C5 14 13 8 24 8C35 8 43 14 43 24Z" />
      <circle className="hot" cx="12.5" cy="24" r="3.2" />
      <circle className="hot" cx="17.5" cy="15.8" r="3.2" />
      <circle className="hot" cx="27.5" cy="14" r="3.2" />
      <circle className="hot" cx="35.5" cy="20" r="3.2" />
      <circle className="hot" cx="34" cy="29.5" r="3.2" />
      <circle className="hot" cx="24.5" cy="33.8" r="3.2" />
      <circle className="hot" cx="15.5" cy="32" r="3.2" />
    </>
  ),
  screening: (
    <>
      <path d="M19.5 31.5C17.5 27 13 23 13.5 15C14 11 18 10 24 10C30 10 34 11 34.5 15C34.9 18.5 33.7 21.5 32 24.2" />
      <path d="M14 13.5C10 7.5 4.5 8.5 4 13.5V16M34 13.5C38 7.5 43.5 8.5 44 13.5V16" />
      <circle className="hot" cx="27.5" cy="32.5" r="8" />
      <path className="hot" pathLength={1} d="M33.5 38.5L39.5 44.5M24 32.5L26.7 35.2L31.3 30" />
    </>
  ),
  fertility: (
    <>
      <path d="M24 44C16.5 44 12 39.5 12 34C12 28.5 16.5 24 24 24C31.5 24 36 28.5 36 34C36 39.5 31.5 44 24 44Z" />
      <circle cx="24" cy="34" r="3.5" />
      <path className="hot" pathLength={1} d="M24 24V12M24 17C16 17 12.5 13 12.5 6.5C20 6.5 24 10 24 17ZM24 14C24 8 28 4.5 35 4.5C35 10.5 31 14 24 14Z" />
    </>
  ),
  planning: (
    <>
      <path d="M10 6H38A4 4 0 0 1 42 10V38A4 4 0 0 1 38 42H10A4 4 0 0 1 6 38V10A4 4 0 0 1 10 6Z" />
      {[14.5, 24, 33.5].flatMap((x) => [14.5, 24, 33.5].map((y) => <circle key={`${x}-${y}`} className={y === 14.5 ? 'hot' : undefined} cx={x} cy={y} r="3" />))}
    </>
  ),
  vaccine: (
    <>
      <path d="M30 8L40 18M35 13L41 7M37.5 3.5L44.5 10.5M27 11L37 21L20 38L10 28ZM12.5 35.5L4 44" />
      <path className="hot" pathLength={1} d="M22 16L26 20M17 21L21 25M27 31L15 23" />
    </>
  ),
  breast: (
    <>
      <path d="M16 44L29.5 20C32 15 31 6 24 6C17 6 16 15 18.5 20L32 44" />
      <path className="hot" pathLength={1} d="M20.5 11.5C22 13.5 26 13.5 27.5 11.5" />
    </>
  ),
  surgery: (
    <>
      <path d={WOMB} />
      <path d={TUBES} />
      <circle className="hot" cx="28" cy="19.5" r="3.4" />
      <circle className="hot" cx="20.5" cy="24" r="2.2" />
    </>
  ),
  report: (
    <>
      <path d="M17 7h-6v37h26V7h-6M17 4h14v7H17Z" />
      <path className="hot" pathLength={1} d="M17 20H31M17 27H31M17 34H25" />
    </>
  ),
};

export function GynecologyIcon({ name }: { name: string }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[gynecologyKind(name)]}
    </svg>
  );
}

/** Header logo: a mother curved around her child. */
export function GynecologyMark() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <circle cx="10" cy="5" r="2.7" />
      <path d="M8 11C4 14 4.5 21 11 21C17 21 19.5 18 19.5 14.5" />
      <circle cx="15" cy="12.5" r="2" />
    </svg>
  );
}
