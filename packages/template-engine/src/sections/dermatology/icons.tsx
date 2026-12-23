import type { ReactNode } from 'react';

export type SkinKind =
  | 'acne' | 'eczema' | 'hair' | 'pigment' | 'laser' | 'mole' | 'fungal' | 'nail' | 'allergy' | 'cosmetic' | 'sun' | 'surgery' | 'report' | 'skin';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, SkinKind]> = [
  [/laser|\bipl\b|\bhifu\b|লেজার/i, 'laser'],
  [/acne|pimple|rosacea|ব্রণ/i, 'acne'],
  [/\bmoles?\b|cancer|melanoma|tumou?r|biops|তিল|আঁচিল পরীক্ষা|ক্যানসার|ক্যান্সার|বায়োপসি|বায়োপসি/i, 'mole'],
  [/fung|ringworm|tinea|scabies|infect|দাদ|ছত্রাক|ফাঙ্গা|খোসপাঁচড়া|স্ক্যাবিস|সংক্রমণ/i, 'fungal'],
  [/\bhair|scalp|alopecia|dandruff|\bprp\b|চুল|টাক|খুশকি/i, 'hair'],
  [/\bnails?\b|নখ/i, 'nail'],
  [/pigment|melasma|vitiligo|dark spot|\bscar|মেছতা|পিগমেন্ট|শ্বেতি|দাগ/i, 'pigment'],
  [/eczema|psoria|dermatitis|dry skin|একজিমা|সোরিয়াসিস|সোরিয়াসিস|শুষ্ক/i, 'eczema'],
  [/allerg|urticaria|hives|itch|rash|patch test|অ্যালার্জি|এলার্জি|চুলকানি|আমবাত/i, 'allergy'],
  [/\bsun|\buv\b|photo|রোদ|সূর্য/i, 'sun'],
  [/wart|cyst|surg|cryo|excision|remov|skin tag|আঁচিল|সিস্ট|অস্ত্রোপচার|সার্জারি/i, 'surgery'],
  [/cosmetic|aesthetic|botox|filler|peel|facial|anti.?ag|wrinkle|glow|কসমেটিক|বোটক্স|ফিলার|পিল|বলিরেখা/i, 'cosmetic'],
  [/report|opinion|follow|review|online|রিপোর্ট|মতামত|ফলো/i, 'report'],
];

export function skinKind(name: string): SkinKind {
  return RULES.find(([test]) => test.test(name))?.[1] ?? 'skin';
}

const FACE = 'M9 18C9 9 15 4 24 4S39 9 39 18V25C39 35 32 44 24 44S9 35 9 25Z';

const ART: Record<SkinKind, ReactNode> = {
  acne: (
    <>
      <path d="M4 25H10C16 25 17 13 24 13S32 25 38 25H44M10 25C15 28 17 34 17.5 39C18 43 30 43 30.5 39C31 34 33 28 38 25" />
      <path className="hot" d="M20 21C20 16 28 16 28 21S24 32 24 32S20 26 20 21Z" />
      <path className="hot" d="M24 4V7M12 8L14 10.5M36 8L34 10.5" />
    </>
  ),
  eczema: (
    <>
      <path d="M5 26C10 22 15 22 19 25S29 29 33 25S40 22 43 24M5 41H43" />
      <path className="hot" d="M14 24L17 30L14 35M26 27L23.5 32L26.5 37M36 24L38 29L35.5 33" />
      <path className="hot" d="M10 15C13 12 17 12 20 14.5M27 16C30 13 34 13 37 15.5" />
    </>
  ),
  hair: (
    <>
      <path d="M4 22H15C19 22 18.5 29 18 34C16 41 20 44 24 44S32 41 30 34C29.5 29 29 22 33 22H44" />
      <path className="hot" d="M24 38C24 24 24 12 34 4" />
      <path d="M8 22C8 15 9 10 13 6M40 22C40 17 41 13 44 10" />
    </>
  ),
  pigment: (
    <>
      <path d={FACE} />
      <path d="M17.5 20h3M27.5 20h3M21 35c2 1.3 4 1.3 6 0" />
      <path className="hot" d="M12.5 26C15 23.5 20.5 24.5 20 28S14.5 32 13 30ZM35.5 26C33 23.5 27.5 24.5 28 28S33.5 32 35 30Z" />
    </>
  ),
  laser: (
    <>
      <path d="M31 3L42 14L31 25L25 26L19 20L20 14ZM33 5L40 12" />
      <path className="hot" d="M20 25L11 34" />
      <path className="hot" d="M11 28V30M5 34H7M15 38L16 39M6.5 29.5L8 31" />
      <path d="M4 41C11 37 17 45 24 41S37 37 44 41" />
    </>
  ),
  mole: (
    <>
      <circle cx="20" cy="20" r="15" />
      <path d="M31 31L43 43" />
      <path className="hot" d="M19 13.5C24 12 28 16 26.5 20C25.5 23 24 26 20 26C15 26.5 13 23 14 19.5C14.5 16.5 16 14.5 19 13.5Z" />
    </>
  ),
  fungal: (
    <>
      <path d="M24 6C35 5 43 14 42 24C41 35 33 43 23 42C13 41 5 33 6 23C7 13 14 7 24 6Z" />
      <path className="hot" strokeDasharray="3.5 3.5" d="M24 13C31 13 35.5 18 35 24.5C34 31 29.5 35.5 23.5 35C17 34.5 13 30 13 24C13.5 17.5 17.5 13.5 24 13Z" />
      <circle className="hot-fill" cx="21" cy="22" r="1.4" />
      <circle className="hot-fill" cx="27" cy="26" r="1.4" />
    </>
  ),
  nail: (
    <>
      <path d="M12 44V17C12 9 17 4 24 4S36 9 36 17V44M14 34C20 37 28 37 34 34" />
      <path className="hot" d="M17 25V17C17 12 20 9 24 9S31 12 31 17V25C28 28 20 28 17 25Z" />
      <path className="hot" d="M18.5 14C22 16 26 16 29.5 14" />
    </>
  ),
  allergy: (
    <>
      <path d="M13 44V34L7 25C5 22 8 19 11 22L15 26V10C15 6 20 6 20 10V20V7C20 3 25 3 25 7V20V9C25 5 30 5 30 9V21V13C30 9 35 9 35 13V32C35 36 33 38 33 41V44" />
      <circle className="hot-fill" cx="21" cy="29" r="1.6" />
      <circle className="hot-fill" cx="27" cy="27" r="1.6" />
      <circle className="hot-fill" cx="25" cy="34" r="1.6" />
      <path className="hot" d="M40 22L43 20M40 29H44" />
    </>
  ),
  cosmetic: (
    <>
      <path d="M8 24H34V38C34 41 32 43 29 43H13C10 43 8 41 8 38ZM6 16H36V24H6ZM14 33H28" />
      <path className="hot" d="M40 4C40.5 8 42 9.5 46 10C42 10.5 40.5 12 40 16C39.5 12 38 10.5 34 10C38 9.5 39.5 8 40 4Z" />
    </>
  ),
  sun: (
    <>
      <path d="M21 17H41L38 38H24ZM26 38H36V44H26Z" />
      <circle className="hot" cx="31" cy="27" r="3.5" />
      <path className="hot" d="M4 14A9 9 0 0 0 14 4M18 7L20 8M8 18L9 20M15 14L17 16" />
    </>
  ),
  surgery: (
    <>
      <path d="M43 5L25 23L29 27C36 21 42 13 43 5ZM25 23L6 40L9 43L29 27" />
      <path className="hot" d="M21 42H43M26 39V45M32 39V45M38 39V45" />
    </>
  ),
  report: (
    <>
      <path d="M17 7H11V44H37V7H31M17 4H31V11H17ZM17 37H31" />
      <path className="hot" d="M24 17C28 22 30 24.5 30 27A6 6 0 0 1 18 27C18 24.5 20 22 24 17Z" />
    </>
  ),
  skin: (
    <>
      <path d="M4 28C9 24 14 24 19 27S29 30 34 27S41 25 44 27M4 36C9 32 14 32 19 35S29 38 34 35S41 33 44 35M10 43C14 41 17 41.5 20 43S29 45 34 43" />
      <path className="hot" d="M24 3C27.5 8 30 11 30 14.5A6 6 0 0 1 18 14.5C18 11 20.5 8 24 3Z" />
    </>
  ),
};

export function SkinIcon({ name }: { name: string }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[skinKind(name)]}
    </svg>
  );
}

/** Header logo: a hair rising from the skin. */
export function SkinMark() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M2 11h4c3 0 2.5 3.5 2 6a4 4 0 1 0 8 0c-.5-2.5-1-6 2-6h4" />
      <path d="M12 17c0-6 0-11 5-14" />
    </svg>
  );
}
