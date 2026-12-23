import type { ReactNode } from 'react';

export type EntKind = 'hearing' | 'ear' | 'vertigo' | 'sinus' | 'nose' | 'throat' | 'voice' | 'sleep' | 'neck' | 'scope' | 'surgery' | 'consult';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, EntKind]> = [
  [/snor|sleep|apn(o)?ea|নাক ডাকা|ঘুম|অ্যাপনিয়া/i, 'sleep'],
  [/vertigo|dizz|balance|bppv|meniere|মাথা ঘোরা|ভার্টিগো|ভারসাম্য/i, 'vertigo'],
  [/hearing|audio|deaf|tinnitus|tympanom|cochlear|শ্রবণ|শোনা|হিয়ারিং|অডিও|বধির/i, 'hearing'],
  [/endoscop|laryngoscop|scopy|এন্ডোস্কো|স্কোপি/i, 'scope'],
  [/voice|hoarse|vocal|larynx|speech|swallow|কণ্ঠ|স্বর|গিলতে/i, 'voice'],
  [/sinus|সাইনাস/i, 'sinus'],
  [/thyroid|neck|lump|salivary|থাইরয়েড|ঘাড়|গলার চাকা|লালাগ্রন্থি/i, 'neck'],
  [/tonsil|adenoid|throat|pharyn|mouth|টনসিল|এডিনয়েড|অ্যাডিনয়েড|গলা/i, 'throat'],
  [/\bears?\b|wax|otitis|ear ?drum|কান/i, 'ear'],
  [/nose|nasal|allerg|septum|polyp|rhin|epistaxis|smell|নাক|এলার্জি|অ্যালার্জি|পলিপ/i, 'nose'],
  [/surg|operation|অপারেশন|সার্জারি|অস্ত্রোপচার/i, 'surgery'],
];

export function entKind(name: string): EntKind {
  return RULES.find(([test]) => test.test(name))?.[1] ?? 'consult';
}

const EAR = 'M13.5 19C12 9.5 18 4 26 4.5S39.5 11 38.5 20C38 26 34.5 28.5 32.8 33C31.2 38 30.5 43.5 24.5 43.5C20 43.5 17.5 40.5 17.5 36.5';
const NOSE = 'M19.5 7C20.5 15 20 19 17 25M28.5 7C27.5 15 28 19 31 25M17 25C12.5 27 10.5 31 11.5 34.5C12.7 38 17 37.8 19.8 36.2C22 39.2 26 39.2 28.2 36.2C31 37.8 35.3 38 36.5 34.5C37.5 31 35.5 27 31 25M15.5 33.3C16.7 31.6 19.2 32 19.8 34M32.5 33.3C31.3 31.6 28.8 32 28.2 34';
const HEAD = 'M31 44V37.5C37 34 40 29 40 22.5C40 12.5 33 5.5 23.5 5.5C14.5 5.5 9.5 11.5 9.5 18.5C9.5 21.5 7 24.5 5.5 27C5 28.5 6.5 29.5 9 29.5C8.5 32 9 33 9.5 34.5C10 38 13 38.5 18.5 37.5V44';
const LIPS = 'M4 24C8 15.5 16 11 20.5 12C22 12.4 23 13 24 13C25 13 26 12.4 27.5 12C32 11 40 15.5 44 24C41 34.5 34 39 24 39S7 34.5 4 24Z';

const ART: Record<EntKind, ReactNode> = {
  hearing: (
    <>
      <path d="M20 19C18.8 10.5 24 5 31 5.5S43 11.5 42 20C41.4 25.5 38.5 28 37 32.5C35.5 37.5 35 43 29.5 43C25.5 43 23.5 40 23.5 36.5M25.5 19.5C25 14 28 11 31.5 11.3S37.3 15 36.5 20C36 24 33 25.5 32 29.5" />
      <path className="hot" pathLength={1} d="M14.5 18C12.7 22 12.7 26 14.5 30" />
      <path className="hot" pathLength={1} d="M8 14C5 20.5 5 27.5 8 34" />
    </>
  ),
  ear: (
    <>
      <path d={EAR} />
      <path d="M19 19.5C18.4 13.5 21.8 10 26 10.3S33.5 14.5 32.5 20C31.8 24.5 28.5 26 27.5 30.5" />
      <path className="hot" pathLength={1} d="M14.5 24.5C18.5 24 21 26.5 20.5 29.5C20 32 18 33 18.5 35C19 37 21.5 37.5 23.5 36.5" />
    </>
  ),
  vertigo: (
    <>
      <path d={HEAD} />
      <path className="hot" pathLength={1} d="M24.5 20.5C25.5 19 23.5 17.5 22 18.5C19.5 20 20.5 24.5 24 25C28.5 25.5 31 21.5 29.5 17.5C28 13 22.5 11.5 18.5 14" />
    </>
  ),
  sinus: (
    <>
      <path d={NOSE} />
      <path className="hot" pathLength={1} d="M4.5 18.5C8 16 12.5 16 14.5 18C14.5 21.5 11.5 25.5 7.5 26C5 24.5 4 21 4.5 18.5Z" />
      <path className="hot" pathLength={1} d="M43.5 18.5C40 16 35.5 16 33.5 18C33.5 21.5 36.5 25.5 40.5 26C43 24.5 44 21 43.5 18.5Z" />
    </>
  ),
  nose: (
    <>
      <path d={NOSE} />
      <path className="hot" pathLength={1} d="M17.5 42.5V45M24 43V45.5M30.5 42.5V45" />
    </>
  ),
  throat: (
    <>
      <path d={LIPS} />
      <path d="M9 24C12.5 19 18 17 24 17S35.5 19 39 24C36.5 31.5 31.5 34.5 24 34.5S11.5 31.5 9 24Z" />
      <path className="hot" pathLength={1} d="M15.5 28C16 23 19 21.5 22.8 22C23 24.5 23 26.5 24 26.5S25 24.5 25.2 22C29 21.5 32 23 32.5 28" />
    </>
  ),
  voice: (
    <>
      <path d="M26 43.5V38C30.5 35 33 31 33 25.5C33 16 27 9.5 19 6.5M9 5C9.5 9 9.5 12 8.5 15C7.5 17.5 4.5 20 4 22C4 23.5 5.5 24 7.5 24.2C7 26 7.8 27 9.5 27.5C7.8 28.3 7.8 29.5 8.3 31C7.8 34.5 10 36.3 15.5 36V43.5" />
      <path className="hot" pathLength={1} d="M37.5 20C39 23.5 39 27.5 37.5 31" />
      <path className="hot" pathLength={1} d="M42 16.5C44.5 22.5 44.5 28.5 42 34.5" />
    </>
  ),
  sleep: (
    <>
      <path d={HEAD} />
      <path d="M11.5 20.5C12.5 22 14.3 22 15.5 20.8" />
      <path className="hot" pathLength={1} d="M26 11H33.5L26 20H33.5" />
      <path className="hot" pathLength={1} d="M19 23.5H23L19 28.5H23" />
    </>
  ),
  neck: (
    <>
      <path d="M16 4V17C16 24 5 25 4 34V44M32 4V17C32 24 43 25 44 34V44" />
      <path className="hot" pathLength={1} d="M24 30C22 30 21.5 32.5 19 33.5C15.5 34.5 14 30.5 15 26C15.8 22 18.8 20.5 20.5 23.5C21.5 25.5 22 26.5 24 26.5S26.5 25.5 27.5 23.5C29.2 20.5 32.2 22 33 26C34 30.5 32.5 34.5 29 33.5C26.5 32.5 26 30 24 30Z" />
    </>
  ),
  scope: (
    <>
      <path d="M5 11H13V27H5ZM13 14L20 16V22L13 24M9 27V31C9 38 14 42 21 42H27C35 42 38 37 38 31V24" />
      <path d="M35 24V18H41V24Z" />
      <path className="hot" pathLength={1} d="M38 13V6M32.5 14.5L28.5 9M43.5 14.5L46 11" />
    </>
  ),
  surgery: (
    <>
      <path d="M6 42L25 23M6 42C16 42 24 38 29.5 27.5L25 23M25 23L38 6.5C41 4.5 44 7.5 42 10.5L29.5 27.5" />
      <path className="hot" pathLength={1} d="M30 42H43" />
    </>
  ),
  consult: (
    <>
      <path d="M21 8H33C37 8 40 11 40 15S37 22 33 22H21L6 17V13ZM27 22L24 43H33L35 22" />
      <path className="hot" pathLength={1} d="M21 8V22M28 30H31" />
    </>
  ),
};

export function EntIcon({ name }: { name: string }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[entKind(name)]}
    </svg>
  );
}

/** Header logo: an ear. */
export function EntMark() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M6 9.5a6.5 6.5 0 1 1 13 0c0 3-2 4-3 6.5S14.5 21.5 11.5 21.5A3.5 3.5 0 0 1 8 18M9.5 10a3 3 0 1 1 6 0c0 1.8-2.5 2.2-2.5 4.5" />
    </svg>
  );
}
