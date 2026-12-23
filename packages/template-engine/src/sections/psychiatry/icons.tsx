import type { ReactNode } from 'react';

type MindKind =
  | 'anxiety' | 'mood' | 'sleep' | 'child' | 'recovery' | 'family' | 'loop' | 'memory' | 'medicine' | 'assess' | 'talk' | 'mind';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, MindKind]> = [
  [/addict|de-?addiction|substance|alcohol|drug (use|abuse|depend)|smoking|tobacco|rehab|আসক্ত|মাদক|নেশা|ধূমপান/i, 'recovery'],
  [/child|adolesc|teen|autis|adhd|school|parenting|শিশু|কিশোর|অটিজম|এডিএইচডি/i, 'child'],
  [/couple|marital|marriage|family|relationship|sexual|দাম্পত্য|পারিবারিক|পরিবার|যৌন/i, 'family'],
  [/\bocd\b|obsess|compuls|শুচিবা|ওসিডি/i, 'loop'],
  [/dement|memory|alzheimer|elder|old age|geriatr|স্মৃতি|ডিমেনশিয়া|প্রবীণ|বার্ধক্য/i, 'memory'],
  [/sleep|insomni|ঘুম|নিদ্রা/i, 'sleep'],
  [/anxi|panic|stress|phobi|trauma|ptsd|worry|উদ্বেগ|দুশ্চিন্তা|প্যানিক|আতঙ্ক|মানসিক চাপ|ফোবি/i, 'anxiety'],
  [/depress|mood|bipolar|mania|postnatal|postpartum|বিষণ্|মন খারাপ|বাইপোলার|ডিপ্রেশন/i, 'mood'],
  [/medic(ine|ation)|prescri|follow|ওষুধ|ঔষধ|প্রেসক্রিপশন|ফলো/i, 'medicine'],
  [/assess|evaluat|diagnos|report|opinion|certificate|মূল্যায়ন|মূল্যায়ন|রোগনির্ণয়|রোগনির্ণয়|রিপোর্ট|মতামত/i, 'assess'],
  [/counsel|therap|\bcbt\b|talk|consult|কাউন্সেলিং|থেরাপি|পরামর্শ/i, 'talk'],
];

export function mindKind(name: string): MindKind {
  return RULES.find(([test]) => test.test(name))?.[1] ?? 'mind';
}

const HEAD =
  'M14.5 44C15 40.5 14.8 38 13.4 35.4C10.4 32 7.5 27 7.5 20C7.5 10 14.5 3.5 23 3.5C30 3.5 33.6 8 33.6 14C33.6 17 33.2 17.5 33.7 18.5L36.6 23.5C37 24.4 36.3 25 34.9 25.2C34.2 26.4 35.1 27.6 34.6 29C34.3 30.2 34.7 31.6 34 33.2C33.2 35 31 35.2 28.6 35C26.6 35 25.6 36.4 25.6 38.4C25.6 40.6 26 42.4 26.8 44';

const ART: Record<MindKind, ReactNode> = {
  mind: (
    <>
      <path d={HEAD} />
      <path className="hot" d="M20.5 27V16M20.5 17.500C16.5 17.5 14.5 15 14.5 11.500C18 11.5 20.5 13.5 20.5 17.500ZM20.5 21.500C20.5 17.5 23 15.5 27 15.500C27 19.5 24.5 21.5 20.5 21.500Z" />
    </>
  ),
  anxiety: (
    <>
      <path d={HEAD} />
      <path className="hot" d="M14 18C12.5 11 22 7.5 26.5 12C31 17 24 24 18 21.500C12.5 19 15.5 11.5 21 12.500C27 13.5 27 21 21.5 20.500C17.5 20 18 15.5 21 16C24 17 22 25 26 28C28.5 29.7 31 29.2 34 29.2" />
    </>
  ),
  mood: (
    <>
      <path d="M14 39.500C5 39.5 4.5 28 13 27.500C13.5 19 25 16.5 28.5 24C37.5 21.5 42 29 39 34.500C37.5 38 35 39.5 31.5 39.500Z" />
      <path className="hot" d="M23 18.500A8.5 8.5 0 1 1 37 22.500M30 3V5.500M17.5 7.500L19.3 9.300M42.5 7.500L40.7 9.300M45.5 18.500H43" />
    </>
  ),
  sleep: (
    <>
      <path d="M21 7A18 18 0 1 0 41 29.500A15.5 15.5 0 0 1 21 7Z" />
      <path className="hot" d="M30 7.500H37L30 15.500H37M39 18.500H43.500L39 24H43.5" />
    </>
  ),
  child: (
    <>
      <circle cx="17" cy="13" r="7" />
      <path d="M5 43V35C5 28.5 9.5 25 17 25C20.5 25 23.3 25.8 25.3 27.3" />
      <circle className="hot" cx="33.5" cy="26" r="5.2" />
      <path className="hot" d="M24 43V41C24 36.7 27.5 34.5 33.5 34.500S43 36.7 43 41V43" />
    </>
  ),
  recovery: (
    <>
      <path d="M20.5 30.500L15.7 35.300A6.4 6.4 0 0 1 6.7 26.300L14.2 18.800A6.4 6.4 0 0 1 23 18.6" />
      <path d="M27.5 17.500L32.3 12.700A6.4 6.4 0 0 1 41.3 21.700L33.8 29.200A6.4 6.4 0 0 1 25 29.4" />
      <path className="hot" d="M17 6L18.5 11M8 11L12 14M31 42L29.5 37M40 37L36 34" />
    </>
  ),
  family: (
    <>
      <circle cx="13" cy="21" r="6" />
      <circle cx="35" cy="21" r="6" />
      <path d="M3 43V40C3 34.5 6.5 31.5 13 31.500S23 34.5 23 40V43M25 43V40C25 34.5 28.5 31.5 35 31.500S45 34.5 45 40V43" />
      <path className="hot" d="M24 14C19.5 11 18 8.8 18 6.800A3.1 3.1 0 0 1 24 5.600A3.1 3.1 0 0 1 30 6.800C30 8.8 28.5 11 24 14Z" />
    </>
  ),
  loop: (
    <>
      <path d="M41 20A17.5 17.5 0 0 0 9 15.500M7 28A17.5 17.5 0 0 0 39 32.5" />
      <path d="M8.5 7V16H17.500M39.5 41V32H30.5" />
      <path className="hot" d="M17.5 24.500L22 29L31 19.5" />
    </>
  ),
  memory: (
    <>
      <path d={HEAD} />
      <circle className="hot" cx="21" cy="17" r="7.5" />
      <path className="hot" d="M21 12.500V17L24 19" />
    </>
  ),
  medicine: (
    <>
      <path d="M28 43H9V5H27L35 13V23M27 5V13H35M15 19H28M15 26H24M15 33H21" />
      <path className="hot" d="M28.2 38.300L36.3 30.200A4.5 4.5 0 0 1 42.7 36.600L34.6 44.700A4.5 4.5 0 0 1 28.2 38.300ZM32.2 34.300L38.6 40.7" />
    </>
  ),
  assess: (
    <>
      <path d="M17 8H9V44H39V8H31M17 4.500H31V11.500H17ZM25 21H33M25 29.500H33M25 38H33" />
      <path className="hot" d="M14.5 20.800L16.7 23L20.5 18.800M14.5 29.300L16.7 31.500L20.5 27.300M14.5 37.800L16.7 40L20.5 35.8" />
    </>
  ),
  talk: (
    <>
      <path d="M15 28.500L8.5 34V28.500A4.5 4.5 0 0 1 4 24V10.500A4.5 4.5 0 0 1 8.5 6H27A4.5 4.5 0 0 1 31.5 10.500V13M11 14H24M11 20.500H16" />
      <path className="hot" d="M24.5 18.500H39.500A4.5 4.5 0 0 1 44 23V33A4.5 4.5 0 0 1 39.5 37.500V43L33 37.500H24.500A4.5 4.5 0 0 1 20 33V23A4.5 4.5 0 0 1 24.5 18.500ZM26.5 28H26.600M32 28H32.100M37.5 28H37.6" />
    </>
  ),
};

export function MindIcon({ name }: { name: string }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[mindKind(name)]}
    </svg>
  );
}

/** Header logo: a head in profile with a leaf inside. */
export function MindMark() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M7 22v-4.200C4.8 16 3.5 13.5 3.5 10.500C3.5 5.5 7 2 11.5 2S19 5.2 19 9.200L21 13.500H19V16A2.5 2.5 0 0 1 16.5 18.500H14.500V22" />
      <path d="M8.5 11.500C8.5 8.5 10.5 7 14 7C14 10.3 12 12 8.5 11.500Z" />
    </svg>
  );
}
