import type { ReactNode } from 'react';

type DentalKind =
  | 'rootcanal' | 'implant' | 'crown' | 'braces' | 'whitening' | 'filling' | 'extraction' | 'scaling' | 'gum'
  | 'denture' | 'child' | 'xray' | 'report' | 'follow' | 'checkup' | 'tooth';

/** Which drawing suits a service, from its own name in either language. First match wins. */
const RULES: Array<[RegExp, DentalKind]> = [
  [/root canal|\brct\b|endodont|pulp|রুট ক্যানেল|রুট ক্যানাল|মজ্জা/i, 'rootcanal'],
  [/implant|ইমপ্ল্যান্ট|ইমপ্লান্ট/i, 'implant'],
  [/denture|false teeth|ডেনচার|কৃত্রিম দাঁত|নকল দাঁত|দাঁত বাঁধাই/i, 'denture'],
  [/crown|bridge|\bcap\b|veneer|prostho|ক্রাউন|ব্রিজ|ক্যাপ|ভিনিয়ার/i, 'crown'],
  [/brace|align|orthodon|crooked|ব্রেস|অ্যালাইনার|আঁকাবাঁকা|অর্থোডন/i, 'braces'],
  [/scal|polish|clean|hygiene|স্কেলিং|পলিশ|পরিষ্কার/i, 'scaling'],
  [/child|kid|p(a)?ediatric|milk t|শিশু|বাচ্চা|দুধদাঁত/i, 'child'],
  [/whiten|bleach|cosmetic|smile|সাদা|হোয়াইটেনিং|কসমেটিক|সৌন্দর্য/i, 'whitening'],
  [/fill|cavit|caries|decay|restor|ফিলিং|গর্ত|ক্ষয়|ক্যারিজ/i, 'filling'],
  [/extract|wisdom|remov|surg|তোলা|আক্কেল|সার্জারি/i, 'extraction'],
  [/\bgums?\b|periodon|gingiv|bleed|মাড়ি/i, 'gum'],
  [/x-?ray|\bopg\b|\bcbct\b|এক্স-?রে|ওপিজি/i, 'xray'],
  [/report|opinion|রিপোর্ট|মতামত/i, 'report'],
  [/follow|ফলো/i, 'follow'],
  [/check|exam|consult|family|screen|চেকআপ|পরীক্ষা|পরামর্শ|পরিবার|পারিবারিক/i, 'checkup'],
];

export const dentalKind = (name: string): DentalKind => RULES.find(([test]) => test.test(name))?.[1] ?? 'tooth';

const TOOTH =
  'M24 11C20.5 8.2 16.8 6.8 13.6 7.4C8.7 8.4 6.6 13 7.4 18.4C8 22.6 9.9 25 10.8 29C11.8 33.6 12.3 40.2 15.3 41.4C18.6 42.6 18.8 36 20 32.4C20.9 29.6 22.3 28.4 24 28.4C25.7 28.4 27.1 29.6 28 32.4C29.2 36 29.4 42.6 32.7 41.4C35.7 40.2 36.2 33.6 37.2 29C38.1 25 40 22.6 40.6 18.4C41.4 13 39.3 8.4 34.4 7.4C31.2 6.8 27.5 8.2 24 11Z';

/** The same tooth smaller, its line kept at the common weight. */
const small = (x: number, y: number, s: number, hot = false) => (
  <path className={hot ? 'hot' : undefined} d={TOOTH} transform={`translate(${x} ${y}) scale(${s})`} style={{ strokeWidth: 1.35 / s }} />
);

const ART: Record<DentalKind, ReactNode> = {
  tooth: (
    <>
      <path d={TOOTH} />
      <path className="hot" d="M12.4 18.6C12 15 13 12.8 15.6 12.2" />
    </>
  ),
  rootcanal: (
    <>
      <path d={TOOTH} />
      <path className="hot" d="M15.8 37C16.2 32 17.6 28.6 17 24.6C16.4 21.6 14.8 18 16.6 16.8C18.4 16 19.6 19 24 19S29.6 16 31.4 16.8C33.2 18 31.6 21.6 31 24.6C30.4 28.6 31.8 32 32.2 37" />
    </>
  ),
  implant: (
    <>
      <path d="M12.6 21.6C9.6 17 8.6 11 11.4 7.8C14.6 4.4 19.6 5 24 7.8C28.4 5 33.4 4.4 36.6 7.8C39.4 11 38.4 17 35.4 21.6C31 23.2 17 23.2 12.6 21.6Z" />
      <path d="M20 23V27M28 23V27M18.4 27H29.6L27.4 42C27 44.4 21 44.4 20.6 42Z" />
      <path className="hot" d="M16.6 32L31 29.8M17.2 36.4L30.4 34.2M18 40.8L29.6 38.6" />
    </>
  ),
  denture: (
    <>
      <path d="M6.4 41C3.4 20 10 6.4 24 6.4S44.6 20 41.6 41H32.8C34.6 26 32 18.4 24 18.4S13.4 26 15.2 41Z" />
      <path className="hot" d="M5.6 30H14.6M8.4 18.4L15.8 23M16 9L19.6 18.8M42.4 30H33.4M39.6 18.4L32.2 23M32 9L28.4 18.8M24 6.4V18.4" />
    </>
  ),
  crown: (
    <>
      <path className="hot" d="M9.4 21.4C6.4 14 9 7.4 14.4 6.6C17.8 6.2 20.8 7.4 24 9.6C27.2 7.4 30.2 6.2 33.6 6.6C39 7.4 41.6 14 38.6 21.4C33 23.6 15 23.6 9.4 21.4Z" />
      <path d="M12.4 30.4C13.6 27.4 18 27 24 27S34.4 27.4 35.6 30.4C36.2 35 35.2 42.8 32.4 43C29 43 29.2 37 24 37S19 43 15.6 43C12.8 42.8 11.8 35 12.4 30.4Z" />
    </>
  ),
  braces: (
    <>
      <path d={TOOTH} />
      <path className="hot" d="M2.5 19.5H18.4M29.6 19.5H45.5M18.4 16.2C18.4 14.6 19.4 13.9 20.6 13.9H27.4C28.6 13.9 29.6 14.6 29.6 16.2V22.8C29.6 24.4 28.6 25.1 27.4 25.1H20.6C19.4 25.1 18.4 24.4 18.4 22.8Z" />
    </>
  ),
  whitening: (
    <>
      {small(-3.4, 6.4, 0.88)}
      <path className="hot" d="M39.4 3.4C40 8.2 41.4 9.6 46 10.2C41.4 10.8 40 12.2 39.4 17C38.8 12.2 37.4 10.8 32.8 10.2C37.4 9.6 38.8 8.2 39.4 3.4ZM41 24V30M38 27H44" />
    </>
  ),
  filling: (
    <>
      <path d={TOOTH} />
      <path className="hot" d="M17.4 7.6C17.6 12 18.4 17.4 21 18.6C22.8 19.4 25.2 19.4 27 18.6C29.6 17.4 30.4 12 30.6 7.6M20.6 13.6L25.6 10.4M22.2 17.2L28.6 12.8" />
    </>
  ),
  extraction: (
    <>
      {small(6.7, -2.6, 0.72)}
      <path className="hot" d="M3 31.6H8.6C13 31.6 11.6 44 16.6 44S19.6 38.4 24 38.4S26.4 44 31.4 44S35 31.6 39.4 31.6H45" />
    </>
  ),
  scaling: (
    <>
      {small(-4.2, 6.4, 0.88)}
      <path className="hot" d="M45 4L38.4 17.4C36.4 21.4 40.6 24.4 37.6 28C36 29.8 34 29.4 32.8 28.2" />
      <path className="hot" d="M42.4 9.2L45.2 10.6M40.6 12.8L43.4 14.2" />
    </>
  ),
  gum: (
    <>
      <path d={TOOTH} />
      <path className="hot" d="M2.5 26.5C6 26.5 7.6 31.6 12.4 31.6C17.4 31.6 18.6 25 24 25S30.6 31.6 35.6 31.6C40.4 31.6 42 26.5 45.5 26.5" />
    </>
  ),
  child: (
    <>
      <path d={TOOTH} />
      <path className="hot" d="M17.8 19C19 21.8 21.2 23.2 24 23.2S29 21.8 30.2 19" />
    </>
  ),
  xray: (
    <>
      <path d="M12 4.5H36C38.6 4.5 40 6 40 8.5V39.5C40 42 38.6 43.5 36 43.5H12C9.4 43.5 8 42 8 39.5V8.5C8 6 9.4 4.5 12 4.5Z" />
      {small(11.3, 10.6, 0.53, true)}
    </>
  ),
  report: (
    <>
      <path d="M17 7H11V44H37V7H31M17 4H31V11H17Z" />
      {small(13.4, 15, 0.44, true)}
    </>
  ),
  follow: (
    <>
      <path d="M10.5 9H37.5C39.7 9 41 10.3 41 12.5V38.5C41 40.7 39.7 42 37.5 42H10.5C8.3 42 7 40.7 7 38.5V12.5C7 10.3 8.3 9 10.5 9ZM7 18H41M16 5V12M32 5V12" />
      <path className="hot" d="M17.5 30L22.2 34.4L31 25.4" />
    </>
  ),
  checkup: (
    <>
      <circle cx="29.6" cy="17.4" r="13" />
      <path d="M20 26.2L17.2 30.4L6 44.4" />
      {small(17.4, 5.4, 0.51, true)}
    </>
  ),
};

export function DentalIcon({ name }: { name: string }) {
  return (
    <svg className="cx-icon" viewBox="0 0 48 48" aria-hidden focusable="false">
      {ART[dentalKind(name)]}
    </svg>
  );
}

export function DentalMark() {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      <path d="M12 5.2C10 3.6 8.2 3 6.6 3.3C4 3.8 3 6.2 3.4 9C3.7 11 4.6 12.2 5 14.2C5.5 16.8 5.7 20.5 7.4 21C9.2 21.4 9.2 18 9.9 16.1C10.4 14.8 11.1 14.2 12 14.2C12.9 14.2 13.6 14.8 14.1 16.1C14.8 18 14.8 21.4 16.6 21C18.3 20.5 18.5 16.8 19 14.2C19.4 12.2 20.3 11 20.6 9C21 6.2 20 3.8 17.4 3.3C15.8 3 14 3.6 12 5.2Z" />
    </svg>
  );
}
