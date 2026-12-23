import type { ReactNode } from 'react';

export type EyeKind =
  | 'exam' | 'glasses' | 'cataract' | 'glaucoma' | 'retina' | 'child' | 'dry' | 'red' | 'laser' | 'contact' | 'lid' | 'cornea' | 'injury' | 'report';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, EyeKind]> = [
  [/cataract|phaco|\biol\b|lens implant|ছানি|ফ্যাকো|লেন্স প্রতিস্থাপন/i, 'cataract'],
  [/glaucoma|eye pressure|intraocular pressure|গ্লুকোমা|গ্লকোমা|চোখের চাপ/i, 'glaucoma'],
  [/child|kid|p(a)?ediatric|squint|strabism|lazy eye|amblyop|শিশু|বাচ্চা|ট্যারা|টেরা|অলস চোখ/i, 'child'],
  [/lasik|laser|refractive surg|\bprk\b|\bsmile\b|ল্যাসিক|লেজার/i, 'laser'],
  [/retin|diabet|macula|vitre|floater|\boct\b|fundus|রেটিনা|ডায়াবেটি|ডায়াবেটি|ম্যাকুলা/i, 'retina'],
  [/contact lens|কন্টাক্ট|কনট্যাক্ট/i, 'contact'],
  [/cornea|kerato|pterygium|কর্নিয়া|কর্নিয়া|নেত্রস্বচ্ছ/i, 'cornea'],
  [/\bdry|tear|water(y|ing)|duct|শুষ্ক|শুকনো|পানি পড়া|পানি পড়া|নেত্রনালি/i, 'dry'],
  [/\bred\b|infect|conjunctiv|allerg|uveit|itch|চোখ ওঠা|লাল|সংক্রমণ|অ্যালার্জি|এলার্জি/i, 'red'],
  [/lid|oculoplast|ptosis|stye|chalaz|পাতা|অঞ্জনি/i, 'lid'],
  [/injur|emergenc|foreign body|trauma|আঘাত|জরুরি/i, 'injury'],
  [/glasses|spectacle|refract|power|myop|vision|sight|চশমা|পাওয়ার|পাওয়ার|দৃষ্টি/i, 'glasses'],
  [/report|opinion|follow|review|রিপোর্ট|মতামত|ফলো/i, 'report'],
];

export function eyeKind(name: string): EyeKind {
  return RULES.find(([test]) => test.test(name))?.[1] ?? 'exam';
}

const EYE = 'M3 25C9 15 16 10.5 24 10.5S39 15 45 25C39 34 32 38 24 38S9 34 3 25Z';

const ART: Record<EyeKind, ReactNode> = {
  exam: (
    <>
      <path d="M6 15V6H15M33 6H42V15M42 33V42H33M15 42H6V33" />
      <path d="M8.5 24.5C13 18 18 15 24 15S35 18 39.5 24.5C35 30.5 30 33.5 24 33.5S13 30.5 8.5 24.5Z" />
      <circle className="hot" cx="24" cy="24.3" r="5" />
    </>
  ),
  glasses: (
    <>
      <circle cx="13.5" cy="27" r="9.5" />
      <circle cx="34.5" cy="27" r="9.5" />
      <path d="M4.2 25L7.5 12.5H11M43.8 25L40.5 12.5H37M22.6 24.5C23.4 23.6 24.6 23.6 25.4 24.5" />
      <path className="hot" d="M9 26A5 5 0 0 1 12.5 22.2M30 26A5 5 0 0 1 33.5 22.2" />
    </>
  ),
  cataract: (
    <>
      <path d={EYE} />
      <circle cx="24" cy="24.2" r="9.5" />
      <path className="hot" d="M17.2 21C19 19 21 23 23.5 21S28.5 19 30.8 21M16.6 25.5C19 23.5 21 27.5 24 25.5S29 23.5 31.4 25.5M19 30C21 28.5 22.5 31.5 24.5 30S28 28.5 29.4 30" />
    </>
  ),
  glaucoma: (
    <>
      <path d="M9.5 15.5A16 16 0 1 1 9.5 32.5C5 29 5 19 9.5 15.5ZM37.5 29L45 33M35.4 33.5L42.5 37.5" />
      <path className="hot" d="M22 20.5V13M19 15.5L22 12.5L25 15.5M22 27.5V35M19 32.5L22 35.5L25 32.5M26 24H33M30.5 21L33.5 24L30.5 27" />
    </>
  ),
  retina: (
    <>
      <circle cx="24" cy="24" r="19" />
      <circle cx="32.5" cy="24" r="3.8" />
      <path className="hot" d="M31.5 20.3C29 13.5 22 11 15 13M31.5 27.7C29 34.5 22 37 15 35M26 13.8C24 16.5 20.5 18 17.5 18M26 34.2C24 31.5 20.5 30 17.5 30" />
      <circle className="hot-fill" cx="16.5" cy="24" r="1.7" />
    </>
  ),
  child: (
    <>
      <path d="M24 6A18 18 0 1 0 24 42A18 18 0 1 0 24 6ZM24 6C20.5 8.5 21.5 12.5 25.5 12.5M18.5 33C22 36 26 36 29.5 33" />
      <path d="M10.5 23.5C13 19.5 19 19.5 21.5 23.5C19 27.5 13 27.5 10.5 23.5ZM26.5 23.5C29 19.5 35 19.5 37.5 23.5C35 27.5 29 27.5 26.5 23.5Z" />
      <circle className="hot-fill" cx="16" cy="23.5" r="2.1" />
      <circle className="hot-fill" cx="29.6" cy="23.5" r="2.1" />
    </>
  ),
  dry: (
    <>
      <path d="M3 19C9 10 16 6 24 6S39 10 45 19C39 27 32 30.5 24 30.5S9 27 3 19Z" />
      <circle cx="24" cy="18.2" r="6.5" />
      <path className="hot" d="M24 32.5C27.3 36.8 28.8 38.8 28.8 41A4.8 4.8 0 0 1 19.2 41C19.2 38.8 20.7 36.8 24 32.5Z" />
    </>
  ),
  red: (
    <>
      <path d={EYE} />
      <circle cx="24" cy="24.2" r="7.5" />
      <path className="hot" d="M7 25C9.5 24 10.5 26 13.5 25M11 20.5C12.5 21 13 22.5 15 22M41 25C38.5 24 37.5 26 34.5 25M37 20.5C35.5 21 35 22.5 33 22M12 30C13.5 29.5 14.5 28.5 16 29M36 30C34.5 29.5 33.5 28.5 32 29" />
    </>
  ),
  laser: (
    <>
      <path d="M3 31C9 22.5 16 18.5 24 18.5S39 22.5 45 31C39 39 32 42.5 24 42.5S9 39 3 31Z" />
      <circle cx="24" cy="30.5" r="7" />
      <path className="hot" d="M24 3V30.5M17.5 5L20 11M30.5 5L28 11" />
      <circle className="hot-fill" cx="24" cy="30.5" r="2.2" />
    </>
  ),
  contact: (
    <>
      <path d="M9 20C9 9 39 9 39 20C39 26.5 33.5 31 24 31S9 26.5 9 20Z" />
      <path className="hot" d="M9 20C11 24.5 16.5 26.5 24 26.5S37 24.5 39 20" />
      <path d="M17 43C17 38 19.5 35.5 24 35.5S31 38 31 43" />
    </>
  ),
  lid: (
    <>
      <path d="M3 27C9 17 16 12.5 24 12.5S39 17 45 27C39 35 32 38.5 24 38.5S9 35 3 27Z" />
      <path d="M17 24A7.5 7.5 0 1 0 31 24" />
      <path className="hot" d="M4.5 24.5C17 21 31 21 43.5 24.5M8 13.5C13 8.5 18 6.5 24 6.5S35 8.5 40 13.5" />
    </>
  ),
  cornea: (
    <>
      <path d="M17 9.5A17 17 0 1 1 17 38.5M17 9.5C20 16 20 32 17 38.5" />
      <path className="hot" d="M17 9.5C4 14 4 34 17 38.5M12.5 17C9 21 9 27 12.5 31" />
    </>
  ),
  injury: (
    <>
      <path d="M24 5L41 11V23C41 33 34 40 24 43.5C14 40 7 33 7 23V11Z" />
      <path d="M12 24C16 18.5 20 16.5 24 16.5S32 18.5 36 24C32 29 28 31 24 31S16 29 12 24Z" />
      <circle className="hot" cx="24" cy="23.7" r="3.8" />
    </>
  ),
  report: (
    <>
      <path d="M17 7H11V44H37V7H31M17 4H31V11H17ZM17 37H27" />
      <path d="M15.5 24C18 20 21 18.5 24 18.5S30 20 32.5 24C30 27.8 27 29.5 24 29.5S18 27.8 15.5 24Z" />
      <circle className="hot-fill" cx="24" cy="24" r="2.4" />
    </>
  ),
};

export function EyeIcon({ name }: { name: string }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[eyeKind(name)]}
    </svg>
  );
}

export function EyeMark() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M2 12C5 7 8.3 5 12 5S19 7 22 12C19 17 15.7 19 12 19S5 17 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
