import type { ReactNode } from 'react';

export type NeuroKind =
  | 'headache' | 'stroke' | 'epilepsy' | 'movement' | 'memory' | 'nerve' | 'spine' | 'balance' | 'sleep' | 'test' | 'report' | 'brain';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, NeuroKind]> = [
  [/headache|migraine|মাথাব্যথা|মাথা ব্যথা|মাইগ্রেন/i, 'headache'],
  [/stroke|\btia\b|paralys|bleed|clot|স্ট্রোক|প্যারালাইসিস|পক্ষাঘাত/i, 'stroke'],
  [/epilep|seizure|convuls|fits\b|blackout|মৃগী|খিঁচুনি/i, 'epilepsy'],
  [/\beeg\b|\bemg\b|\bncs\b|\bncv\b|nerve conduction|electro|ইইজি|ইএমজি|এনসিএস|এনসিভি|নার্ভ পরীক্ষা|স্নায়ু পরীক্ষা/i, 'test'],
  [/parkinson|movement|tremor|dystoni|botox|botulinum|spasm|walking|পারকিনসন|কাঁপুনি|নড়াচড়া|বোটক্স/i, 'movement'],
  [/memory|dementia|alzheimer|forget|cognit|স্মৃতি|ডিমেনশিয়া|আলঝেইমার|আলঝাইমার|ভুলে/i, 'memory'],
  [/vertigo|dizz|balance|মাথা ঘোরা|ভার্টিগো|ভারসাম্য/i, 'balance'],
  [/sleep|insomnia|ঘুম|অনিদ্রা/i, 'sleep'],
  [/spin(e|al)|back pain|neck|sciatic|\bdisc\b|মেরুদণ্ড|কোমর|ঘাড়|সায়াটিকা|ডিস্ক/i, 'spine'],
  [/nerve|neuropath|neuralgia|numb|tingl|palsy|carpal|muscle|weakness|myasthen|guillain|স্নায়ু|নার্ভ|অবশ|ঝিনঝিন|পেশি|দুর্বলতা/i, 'nerve'],
  [/report|opinion|follow|review|\bmri\b|\bct\b|রিপোর্ট|মতামত|ফলো|এমআরআই/i, 'report'],
];

export function neuroKind(name: string): NeuroKind {
  return RULES.find(([test]) => test.test(name))?.[1] ?? 'brain';
}

const HEAD = 'M33 44V37C38.5 33.5 42 28 42 21.5C42 12 35 5.5 26 5.5S11 11.5 10.5 20.5L7.2 27.3C6.7 28.5 7.3 29.2 8.3 29.2H10.5V34C10.5 36.3 11.7 37.5 14 37.5H18.5V44';
const BRAIN = 'M20 34.5A6.5 6.5 0 0 1 10.5 31A7.5 7.5 0 0 1 6 20.5A8 8 0 0 1 13.5 10.5A8.5 8.5 0 0 1 26.5 7.5A8.5 8.5 0 0 1 38 13A7.5 7.5 0 0 1 42 24A5.5 5.5 0 0 1 38 31.5';
const UNDER = 'M20 34.5C24 34.5 25.5 37.5 25.5 43.5M31 43.5C31 40 31.5 38 32.5 36.5M38 31.5C41 35.5 37 39 32.5 36.5C29 34.5 32 30.5 38 31.5';

const ART: Record<NeuroKind, ReactNode> = {
  brain: (
    <>
      <path d={BRAIN} />
      <path d={UNDER} />
      <path className="hot" d="M15 29.5C19 24.5 26 26.5 32 22.5M24.5 13.5C22.5 17 26.5 19 24.5 23.5M14.5 17C17 17.5 17.5 20 16.5 22M32.5 14.5C32 16.5 33.5 17.5 35.5 17.5" />
    </>
  ),
  headache: (
    <>
      <path d={HEAD} />
      <path className="hot" d="M22.5 14.5L18.5 21H25L21 27.5M31 13L33.5 10.5M32.5 18.5H36M31 24L33.5 26.5" />
    </>
  ),
  stroke: (
    <>
      <path d={BRAIN} />
      <path d={UNDER} />
      <path className="hot" d="M20 34.5C18.5 29.5 20 26.5 23.5 24.5M26.5 21.5C28 19 28 16.5 27 13.5M27 21.5C30 21 32.5 21.5 35 24" />
      <circle className="hot-fill" cx="25" cy="23" r="2.3" />
    </>
  ),
  epilepsy: (
    <>
      <path d={BRAIN} />
      <path d={UNDER} />
      <path className="hot" d="M26 12L19 21H27.5L21.5 29" />
    </>
  ),
  movement: (
    <>
      <path d="M17 42V35.5C13.5 32.5 11 28.5 9.5 25C8.7 23 11.3 21.8 12.7 23.5L17 28.5V11.5A2.3 2.3 0 0 1 21.6 11.5V21.5V8.5A2.3 2.3 0 0 1 26.2 8.5V21.5V10A2.3 2.3 0 0 1 30.8 10V22.5V14.5A2.2 2.2 0 0 1 35.2 14.5V29C35.2 32 34 34.5 32 36.5V42" />
      <path className="hot" d="M9.5 9C7.5 11.5 7.5 14.5 9.5 17M5 7C2 11 2 15.5 5 19.5M39.5 9C41.5 11.5 41.5 14.5 39.5 17M44 7C47 11 47 15.5 44 19.5" />
    </>
  ),
  memory: (
    <>
      <path d="M18.5 44V37.5H14C11.7 37.5 10.5 36.3 10.5 34V29.2H8.3C7.3 29.2 6.7 28.5 7.2 27.3L10.5 20.5C11 11.5 17 5.5 26 5.5M33 44V37C35.5 35.5 37.5 33.5 39 31" />
      <path className="hot" d="M17.5 21.5A6 6 0 0 1 28.5 18.5A5 5 0 0 1 27 28H21A4.5 4.5 0 0 1 17.5 21.5Z" />
      <path className="hot" d="M32.5 7.5V7.6M37.5 11V11.1M41 16V16.1M42 22V22.1M35 15.5V15.6M37 21.5V21.6" />
    </>
  ),
  nerve: (
    <>
      <circle cx="17" cy="17" r="6.5" />
      <circle cx="17" cy="17" r="1.8" />
      <path d="M12.4 12.4C10.5 10.5 9.5 9 9 5M10 9.7C8 9.7 6.5 9.2 4.5 7.5M18 10.5C18 8 18.5 6 20.5 4M23.2 15C26 14 28 12.5 29 9.5M27 12.9C29 13.5 30.5 13.5 32 12.5M10.6 18.5C8 19 6 18.5 3.5 17M14.5 23C13.5 26 12 28 9 30M12.6 27.3C13 29 13 30.5 12.5 32.5M21.6 21.6L24.5 24.5" />
      <path className="hot" d="M27 27L31 31M33.5 33.5L37.5 37.5M37.5 37.5C40 38 42 37.5 44.5 36M37.5 37.5C38 40 37.5 42 36 44.5" />
    </>
  ),
  spine: (
    <>
      <path d="M15 5.5H27A2 2 0 0 1 29 7.5V11A2 2 0 0 1 27 13H15A2 2 0 0 1 13 11V7.5A2 2 0 0 1 15 5.5ZM16.5 20.5H28.5A2 2 0 0 1 30.5 22.5V26A2 2 0 0 1 28.5 28H16.5A2 2 0 0 1 14.5 26V22.5A2 2 0 0 1 16.5 20.5ZM15 35.5H27A2 2 0 0 1 29 37.5V41A2 2 0 0 1 27 43H15A2 2 0 0 1 13 41V37.5A2 2 0 0 1 15 35.5ZM17 16.75H26M18 31.75H26" />
      <path className="hot" d="M35 5V43M35 16.75C39 17 41.5 19 43 22.5M35 31.75C39 32 41.5 34 43 37.5" />
    </>
  ),
  balance: (
    <>
      <circle cx="24" cy="27" r="7" />
      <path d="M10 44C11 38.5 16.5 36.5 24 36.5S37 38.5 38 44" />
      <path className="hot" d="M15.5 15.5C9 13.5 9.5 8.5 18 6.5C27 4.5 39.5 7 39.5 11.5C39.5 15.5 29 17.5 22 15.5C17.5 14 19 11 24.5 11M35 19L31.5 15.8L35.5 13" />
    </>
  ),
  sleep: (
    <>
      <path d="M38.5 30.5A17 17 0 1 1 20.5 7.5A13.5 13.5 0 0 0 38.5 30.5Z" />
      <path className="hot" d="M29 8H36L29 16H36M39 18H43.5L39 23.5H43.5" />
    </>
  ),
  test: (
    <>
      <path d="M8 32V24A16 16 0 0 1 40 24V32M12.5 21.5C19 18 29 18 35.5 21.5" />
      <path className="hot" d="M6 40H15C17 40 17 35.5 19 35.5S21 44 23 44S25 37.5 27 37.5S29 40 31 40H42" />
      <circle className="hot-fill" cx="16" cy="14.5" r="2" />
      <circle className="hot-fill" cx="24" cy="12.5" r="2" />
      <circle className="hot-fill" cx="32" cy="14.5" r="2" />
    </>
  ),
  report: (
    <>
      <path d="M17 7H11V44H37V7H31M17 4H31V11H17ZM17 38H31" />
      <path className="hot" d="M23.3 17.5C19 17.5 16.5 21 16.5 25S19 32.5 23.3 32.5ZM24.7 17.5C29 17.5 31.5 21 31.5 25S29 32.5 24.7 32.5Z" />
    </>
  ),
};

/** A fine two-tone line icon for a service, chosen from its name. */
export function NeuroIcon({ name }: { name: string }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[neuroKind(name)]}
    </svg>
  );
}
