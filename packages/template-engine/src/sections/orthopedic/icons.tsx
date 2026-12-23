import type { ReactNode } from 'react';

type Kind =
  | 'injection' | 'replacement' | 'sports' | 'fracture' | 'spine' | 'shoulder' | 'hand' | 'foot'
  | 'child' | 'physio' | 'density' | 'report' | 'joint' | 'bone';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, Kind]> = [
  [/inject|\bprp\b|ইনজেকশন|পিআরপি/i, 'injection'],
  [/replac|arthroplast|implant|প্রতিস্থাপন|রিপ্লেসমেন্ট/i, 'replacement'],
  [/sport|ligament|\bacl\b|menisc|arthroscop|sprain|খেলা|স্পোর্টস|লিগামেন্ট|আর্থ্রোস্কোপি|মচকা/i, 'sports'],
  [/child|p(a)?ediatric|club ?foot|শিশু|মুগুর/i, 'child'],
  [/fractur|plaster|\bcast\b|trauma|broken|ফ্র্যাকচার|প্লাস্টার|হাড় ভাঙা|ভাঙা/i, 'fracture'],
  [/spin|\bback|neck|disc|sciatic|scolio|মেরুদণ্ড|কোমর|ঘাড়|পিঠ|ডিস্ক|সায়াটিকা/i, 'spine'],
  [/shoulder|rotator|কাঁধ/i, 'shoulder'],
  [/hand|wrist|carpal|finger|elbow|হাত|কবজি|কব্জি|আঙুল|কনুই/i, 'hand'],
  [/foot|feet|ankle|heel|gait|পায়ের পাতা|গোড়ালি/i, 'foot'],
  [/physio|rehab|exercis|mobility|ফিজিও|পুনর্বাসন|ব্যায়াম/i, 'physio'],
  [/osteopor|densit|calcium|vitamin|অস্টিওপোরোসিস|হাড় ক্ষয়|হাড়ের ঘনত্ব|ক্যালসিয়াম/i, 'density'],
  [/joint|knee|hip|arthrit|জয়েন্ট|হাঁটু|বাত|আর্থ্রাইটিস|গিঁট/i, 'joint'],
  [/x-?ray|report|opinion|follow|review|এক্স-রে|রিপোর্ট|মতামত|ফলো/i, 'report'],
];

export function orthoKind(name: string): Kind {
  // Bangla য়, ড় and ঢ় can be typed as one letter or two; compare them in one form.
  const plain = name.normalize('NFC');
  return RULES.find(([test]) => new RegExp(test.source.normalize('NFC'), 'i').test(plain))?.[1] ?? 'bone';
}

const ART: Record<Kind, ReactNode> = {
  // a knee from the front
  joint: (
    <>
      <path d="M18 4C19 11 18 14 14.5 17.5C11.5 21 13.5 25.5 18 25C21 24.7 22.5 23 24 22.8C25.5 23 27 24.7 30 25C34.5 25.5 36.5 21 33.5 17.5C30 14 29 11 30 4" />
      <path d="M18.5 44C18.8 38 16.5 36.5 14 33.5C12.7 31.5 13.8 30.2 16 30.2H32C34.2 30.2 35.3 31.5 34 33.5C31.5 36.5 29.2 38 29.5 44" />
      <path className="hot" d="M8 21C6 25.5 6 29.5 8 34M40 21C42 25.5 42 29.5 40 34" />
    </>
  ),
  fracture: (
    <>
      <path d="M18 21.5V13C18 10.5 14 10.5 14 7C14 3.5 18.5 3 20.5 5.5C22 7 26 7 27.5 5.5C29.5 3 34 3.5 34 7C34 10.5 30 10.5 30 13V18" />
      <path d="M18 30V35C18 37.5 14 37.5 14 41C14 44.5 18.5 45 20.5 42.5C22 41 26 41 27.5 42.5C29.5 45 34 44.5 34 41C34 37.5 30 37.5 30 35V26.5" />
      <path className="hot" d="M12 28.5L19 24L23 27.5L28 20.5L36 20" />
    </>
  ),
  // three vertebrae from the side
  spine: (
    <>
      <path d="M22 5H38C36.5 8 36.5 10 38 13H22C23.5 10 23.5 8 22 5ZM22 7H16C15 10 10 11 7 14C10 16 16 13 22 11.5" />
      <path d="M20 20H36C34.5 23 34.5 25 36 28H20C21.5 25 21.5 23 20 20ZM20 22H14C13 25 8 26 5 29C8 31 14 28 20 26.5" />
      <path d="M22 35H38C36.5 38 36.5 40 38 43H22C23.5 40 23.5 38 22 35ZM22 37H16C15 40 10 41 7 44C10 46 16 43 22 41.5" />
      <path className="hot" d="M23 16.5H36M22 31.5H35" />
    </>
  ),
  // a runner
  sports: (
    <>
      <circle cx="31" cy="8" r="4" />
      <path d="M27 16L20 27L28 32L25 43M20 27L16 34L6 35M27 16L17 15.5L12 21M27 16L32 22L39 20" />
      <path className="hot" d="M31.5 27C34 29.5 34 34 31.5 36.5M36 24.5C39.5 28.5 39.5 35 36 39" />
    </>
  ),
  // a hip implant: cup, ball and stem
  replacement: (
    <>
      <path d="M17 19A11 11 0 0 1 36.5 10.5" />
      <circle className="hot" cx="27.5" cy="18" r="6" />
      <path className="hot" d="M23.5 22.5L19 27C16.5 29.5 17 34 17.5 45C20.5 45 21 38 23 33C24 30 26 28 28 24" />
      <path d="M12 45V33C9 29 10 23 14.5 23M28.5 45V34" />
    </>
  ),
  // a leg lifting along its arc
  physio: (
    <>
      <circle cx="8" cy="33" r="4" />
      <path d="M14 36H26L40 21M26 36H43M4 42H44" />
      <path className="hot" d="M43.5 31C44 25 42 18.5 37.5 14M37 19V13.5H42.5" />
    </>
  ),
  shoulder: (
    <>
      <path d="M44 9C36 12 30 8 21 9C18.5 9.5 18 12 20 13M43 15C36 16 32 17 31 19.5C32 28 35 34 40 39" />
      <path d="M12 44C13 35 9 30 8.5 23" />
      <path d="M20 44C20 37 22 33 26 29" />
      <circle className="hot" cx="18" cy="23" r="9.5" />
    </>
  ),
  hand: (
    <>
      <path d="M15 44V36C11 32 8 28 5 24.5C4 22 7 20.5 9 22L15 27V11C15 8 19 8 19 11V7C19 4 23.5 4 23.5 7V9C23.5 6 28 6 28 9V14C28 11.5 32 11.5 32 14V30C32 34 30 35 30 38V44" />
      <path className="hot" d="M19 11V23M23.5 9V23M28 14V24M36 36C38.5 38 38.5 42 36 44" />
    </>
  ),
  foot: (
    <>
      <path d="M17 4V21C17 26 10 28 9 34C8.5 39 11 41 15 41H39C43 41 43.5 36 40 34.5C34 32 30 28 30 21V4" />
      <path className="hot" d="M16 32C20 36.5 26 37 31 35M23.5 5V20" />
    </>
  ),
  injection: (
    <>
      <path d="M30 6L42 18M36 12L31 17M33.5 9.5M26 12L36 22L22 36L12 26ZM12 36L17 31" />
      <path className="hot" d="M12 36L5 43M19 19L22.5 22.5M15.5 22.5L19 26" />
    </>
  ),
  child: (
    <>
      <circle cx="24" cy="10" r="6" />
      <path d="M24 16V30M13 21C18 24 30 24 35 21M24 30L17 44M24 30L31 44" />
      <path className="hot" d="M12 33L15 32M10 38L13.5 37.5M36 33L33 32M38 38L34.5 37.5" />
    </>
  ),
  // a bone cut open, its mesh inside
  density: (
    <>
      <path d="M16 44V22C16 18 8 17 8 11C8 5 15 4 19 8C21 10 27 10 29 8C33 4 40 5 40 11C40 17 32 18 32 22V44" />
      <path className="hot" d="M20.5 43V21M27.5 43V21M20.5 27L27.5 32M27.5 27L20.5 32M20.5 38L27.5 43M27.5 38L20.5 43" />
    </>
  ),
  // an X-ray film
  report: (
    <>
      <path d="M8 6H40V42H8ZM20 6V3H28V6" />
      <path className="hot" d="M21 13V20C21 22 17.5 22 17.5 25C17.5 28 22 28 24 26.5C26 28 30.5 28 30.5 25C30.5 22 27 22 27 20V13M20.5 36V33C18 31.5 19 30.5 20.5 30.5H27.5C29 30.5 30 31.5 27.5 33V36" />
    </>
  ),
  bone: (
    <>
      <path d="M31 11C29 6 35 2.5 38 6.5C39 8 40 9 41.5 10C45.5 13 42 19 37 17C34 16 33 17 31 19L19 31C17 33 16 34 17 37C19 42 13 45.5 10 41.5C9 40 8 39 6.5 38C2.5 35 6 29 11 31C14 32 15 31 17 29L29 17C31 15 32 14 31 11Z" />
      <path className="hot" d="M21 27L27 21" />
    </>
  ),
};

export function OrthoIcon({ name }: { name: string }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[orthoKind(name)]}
    </svg>
  );
}

/** The header logo: a kneecap between thigh and shin. */
export function OrthoMark() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M9 2v3.5C9 7.5 6.5 7.5 6.5 10c0 2.5 3.5 2.5 5.5 1 2 1.5 5.5 1.5 5.5-1 0-2.5-2.5-2.5-2.5-4.5V2M9 22v-3.5c0-1.5-2.5-1.8-2.5-3.5h11c0 1.7-2.5 2-2.5 3.5V22" />
    </svg>
  );
}
