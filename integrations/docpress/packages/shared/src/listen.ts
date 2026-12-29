import { ADVICE, BODY, COMPLAINTS, CONSIDER, HABITS, HISTORY, PAIN, SPOKEN_MEDICINES, TESTS, Term } from './catalog';
import type { HeardMedicine, HeardPatient, Possible } from './route';
import { spokenDate, spokenEmail, spokenTime } from './spoken';
import type { Medicine, SummaryKey } from './types';

/*
 * Free-mode understanding: finds known medical words in a Bangla transcript.
 * It only reports words that were said, and everything it finds is marked for the doctor to check.
 */

/** Folds spellings that sound alike, because the speech engine picks between them freely. */
export const foldBangla = (s: string) => s.normalize('NFC').toLowerCase()
  .replace(/[\u200c\u200d।,?!'"’‘“”.;:()-]/g, '').replace(/য\u09bc/g, '\u09df').replace(/[ডঢ]\u09bc/g, '\u09dc')
  .replace(/্যা/g, 'া').replace(/ব্য/g, 'বা').replace(/্য/g, '').replace(/ঁ/g, '').replace(/ী/g, 'ি').replace(/ূ/g, 'ু').replace(/ণ/g, 'ন').replace(/[শষ]/g, 'স').replace(/ৎ/g, 'ত').replace(/ঙ/g, 'ং').replace(/য/g, 'জ').replace(/অা|আ্/g, 'আ').replace(/্/g, '').replace(/বে[থঠ]া/g, 'বাথা');

const ENDINGS = /^(ের|ে|র|টা|টি|গুলো|গুলা|ও|য়|ই|তে|কে|বেন|ছে|ছি|তেছি|ায়|েন|া|ো)*$/;
interface Heard { words: string[]; joined: string; starts: number[] }
function prepare(text: string): Heard {
  const words = foldBangla(text).split(/\s+/).filter(Boolean);
  const starts: number[] = [];
  let joined = '';
  for (const w of words) { starts.push(joined.length); joined += w; }
  return { words, joined, starts };
}

/** At most one wrong letter, for long words only. */
export function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y;
}

const cache = new Map<string, string>();
function folded(phrase: string) {
  let p = cache.get(phrase);
  if (p === undefined) cache.set(phrase, (p = foldBangla(phrase).replace(/\s+/g, '')));
  return p;
}

/** Word positions [from, to) where a phrase was said, ignoring how the engine split it into words. */
function find(h: Heard, phrase: string): [number, number][] {
  const p = folded(phrase);
  const head = p.slice(0, 2);
  const out: [number, number][] = [];
  for (let w = 0; w < h.words.length; w++) {
    const at = h.starts[w];
    if (!h.joined.startsWith(head, at)) continue;
    for (const len of p.length >= 8 ? [p.length, p.length - 1, p.length + 1] : [p.length]) {
      const piece = h.joined.slice(at, at + len);
      if (piece !== p && !(p.length >= 8 && near(piece, p))) continue;
      let to = w + 1;
      while (to < h.words.length && h.starts[to] < at + len) to++;
      const end = to < h.words.length ? h.starts[to] : h.joined.length;
      // The rest of the last word must be a grammatical ending, not a different word.
      if (!ENDINGS.test(h.joined.slice(at + len, end))) continue;
      out.push([w, to]);
      break;
    }
  }
  return out;
}

const NO = new Set(['নেই', 'নাই', 'না', 'নয়', 'হয়নি', 'হয়নাই'].map(foldBangla));
const LINKING = new Set('আছে আছেন হয় হচ্ছে করে করেন ছিল কি কোন কোনো সমস্যা তো আসে জি এখন'.split(' ').map(foldBangla));
/** "জ্বর নেই", "জ্বর আছে? না", but not the cough in "কাশি বমি নেই". */
const denied = (h: Heard, to: number) => {
  const next = h.words.slice(to, to + 3);
  const at = next.findIndex((w) => NO.has(w));
  return at >= 0 && next.slice(0, at).every((w) => LINKING.has(w));
};
function found(h: Heard, terms: readonly Term[], allowDenied = false) {
  const hits: { name: string; from: number; to: number }[] = [];
  for (const [name, ...spoken] of terms) {
    const at = spoken.flatMap((s) => find(h, s).map(([from, to]) => ({ from, to, no: denied(h, to) && !NO.has(h.words[to - 1]) })));
    const yes = at.filter((x) => allowDenied || !x.no);
    if (yes.length) hits.push({ name, from: Math.min(...yes.map((x) => x.from)), to: Math.min(...yes.map((x) => x.to)) });
  }
  return hits.sort((a, b) => a.from - b.from);
}

const DIGITS = 'শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চৌদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ বিশ একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আটাশ উনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ উনচল্লিশ চল্লিশ একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ ছেচল্লিশ সাতচল্লিশ আটচল্লিশ উনপঞ্চাশ পঞ্চাশ একান্ন বায়ান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন আটান্ন উনষাট ষাট একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি উনসত্তর সত্তর একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর উনআশি আশি একাশি বিরাশি তিরাশি চুরাশি পঁচাশি ছিয়াশি সাতাশি আটাশি উননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই'.split(' ');
const NUMBERS = new Map(DIGITS.map((w, i) => [foldBangla(w), i]));
for (const [w, n] of [['জিরো', 0], ['ওয়ান', 1], ['টু', 2], ['থ্রি', 3], ['ফোর', 4], ['ফাইভ', 5], ['সিক্স', 6], ['সেভেন', 7], ['এইট', 8], ['নাইন', 9], ['টেন', 10], ['একটা', 1], ['একটি', 1], ['দুইটা', 2], ['দুটি', 2], ['দুটো', 2], ['দু', 2], ['তিনটা', 3], ['পাচ', 5], ['ছ', 6], ['কুড়ি', 20], ['তিরিশ', 30], ['পয়ত্রিশ', 35], ['পয়তাল্লিশ', 45], ['সইত্রিশ', 37]] as const) NUMBERS.set(foldBangla(w), n);
const HUNDRED = foldBangla('শ');
export const asciiDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));

/** Reads the number that starts at a word: "একশ বিশ" is 120. Returns its value and how many words it took. */
export function numberAt(words: string[], at: number): [number, number] | null {
  const one = (w?: string): number | null => {
    if (!w) return null;
    if (/^[\d০-৯]+$/.test(w)) return Number(asciiDigits(w));
    return NUMBERS.get(w) ?? null;
  };
  const w = words[at];
  if (!w) return null;
  // "একশ", "একশত", "দুইশো"
  const hundreds = w.match(new RegExp(`^(.*?)${HUNDRED}(ত|ো)?$`));
  const lead = hundreds ? (hundreds[1] ? one(hundreds[1]) : null) : null;
  if (lead) { const rest = one(words[at + 1]); return rest !== null && rest > 9 && rest < 100 ? [lead * 100 + rest, 2] : rest !== null && rest > 0 && rest < 10 ? [lead * 100 + rest, 2] : [lead * 100, 1]; }
  const n = one(w);
  if (n === null) return null;
  if (n > 0 && n < 10 && new RegExp(`^${HUNDRED}(ত|ো)?$`).test(words[at + 1] ?? '')) { const rest = one(words[at + 2]); return rest !== null && rest > 0 && rest < 100 ? [n * 100 + rest, 3] : [n * 100, 2]; }
  return [n, 1];
}

const UNITS: [RegExp, string][] = [[/^দিন(?!ে$)/, 'day'], [/^(সপ্তা|হপ্তা)/, 'week'], [/^মাস/, 'month'], [/^(বছর|বতসর)/, 'year'], [/^(ঘনটা|ঘন্টা)/, 'hour']].map(([r, u]) => [r as RegExp, u as string]);
interface Span { text: string; from: number; to: number }
function spans(words: string[]): Span[] {
  const out: Span[] = [];
  for (let i = 0; i < words.length; i++) {
    const n = numberAt(words, i);
    if (!n) continue;
    const unit = UNITS.find(([r]) => r.test(words[i + n[1]] ?? ''))?.[1];
    // "পাঁচশো দিনে" is a strength followed by "a day", not 500 days.
    if (unit && n[0] > 0 && (unit !== 'day' || n[0] <= 120)) { out.push({ text: `${n[0]} ${unit}${n[0] === 1 ? '' : 's'}`, from: i, to: i + n[1] + 1 }); i += n[1]; }
  }
  return out;
}
const said = (h: Heard, from: number, to: number, r: RegExp) => h.words.slice(Math.max(0, from), to).some((w) => r.test(w));

export interface Understood {
  complaints: string[]; history: string[]; habits: string[]; tests: string[]; advice: string[]; vitals: string[];
  followUp: string; allergy: string;
  medicines: HeardMedicine[]; /** Medicines the patient says they already take. */ taking: string[];
  patient: HeardPatient; /** The case in one sentence. */ gist: string; possible: Possible[];
}

const starting = (list: string) => { const p = list.split(' ').map(foldBangla); return (w = '') => p.some((x) => w.startsWith(x)); };
const isOrdered = starting('খাবেন খাবা খাবে খাইবেন খেতে দিলাম দিচ্ছি দিব দেব দিতেছি লিখ নিবেন নেবেন চালাবেন লাগাবেন');
const isTaking = starting('খাইছি খেয়েছি খাই খাচ্ছি খেতাম খাইতাম খাইতেছি খেয়েছিলাম খাইছিলাম নিচ্ছি নিয়েছি');
const isForm = starting('ট্যাবলেট ক্যাপসুল সিরাপ ইনজেকশন ড্রপ ক্রিম মলম ইনহেলার ট্যাব');
const isTimes = starting('বার বেলা');
const isAfter = starting('পর ধরে যাবত থেকে');
const isMg = starting('মিলিগ্রাম এমজি');
const isPart = [starting('সকাল'), starting('দুপুর'), starting('রাত')];
const MEAL: [string[], string][] = [[['ভরা পেট', 'খাওয়ার পর', 'খাবার পর', 'খাবারের পর', 'খাবারের পরে'], 'After meal'], [['খালি পেট', 'খাওয়ার আগে', 'খাবার আগে', 'খাবারের আগে'], 'Before meal']];

/** The dosing said right after a medicine's name. Only what was said; the rest stays empty. */
function dosing(words: string[]): Omit<HeardMedicine, 'spoken'> {
  let strength = '';
  let first = numberAt(words, 0);
  // "চারশো এক শূন্য এক" is 400 and then 1+0+1, never 401. "পাঁচশো দশ দিন" is 500 for 10 days.
  if (first && first[0] > 100 && first[0] % 100 && (first[0] % 100 < 10 || UNITS.some(([r]) => r.test(words[first![1]] ?? '')) || isTimes(words[first[1]])))
    first = [first[0] - (first[0] % 100), first[1] - 1];
  const next = first ? words[first[1]] ?? '' : '';
  if (first && first[0] >= 5 && !isTimes(next) && !/^(টা|টি|চামচ)/.test(next) && !UNITS.some(([r]) => r.test(next))) { strength = `${first[0]}${isMg(next) ? ' mg' : ''}`; words = words.slice(first[1]); }
  let frequency = '';
  let dose = '';
  for (let i = 0; i < words.length; i++) {
    const run = [0, 1, 2].map((k) => numberAt(words, i + k));
    if (!frequency && run.every((n) => n && n[1] === 1 && n[0] <= 2) && run.some((n) => n![0] > 0)) frequency = run.map((n) => n![0]).join('+');
    const n = numberAt(words, i);
    const after = n ? words[i + n[1]] ?? '' : '';
    if (!frequency && n && n[0] > 0 && n[0] <= 6 && isTimes(after)) frequency = n[0] === 1 ? 'Once daily' : `${n[0]} times daily`;
    if (!frequency && n && /^ঘ(ন)?টা/.test(after) && isAfter(words[i + n[1] + 1])) frequency = `Every ${n[0]} hours`;
    if (!dose && n && n[0] > 0 && n[0] <= 4 && after === 'চামচ') dose = `${n[0]} spoon${n[0] > 1 ? 's' : ''}`;
    if (!dose && n && n[0] <= 4 && /(টা|টি|টো)$/.test(words[i]) && after === 'করে') dose = `${n[0]} each time`;
  }
  const joined = words.join('');
  if (!frequency) for (const [w, n] of [['একবার', 1], ['দুইবার', 2], ['দুবার', 2], ['তিনবার', 3], ['চারবার', 4]] as const) if (joined.includes(folded(w))) { frequency = n === 1 ? 'Once daily' : `${n} times daily`; break; }
  if (!frequency) { const parts = isPart.map((r) => (words.some((w) => r(w)) ? 1 : 0)); if (parts.some(Boolean)) frequency = parts.join('+'); }
  const time = spans(words).find((t) => !isAfter(words[t.to]) && !t.text.includes('hour'));
  return { strength, dose, frequency, duration: time?.text ?? (joined.includes(folded('চলবে')) ? 'Continue' : ''), instructions: MEAL.find(([p]) => p.some((x) => joined.includes(folded(x))))?.[1] ?? '' };
}

/** Finds the medicine a Bangla-written word stands for in the doctor's own list, or '' when several sound the same. */
export type MedicineLookup = (word: string) => string | undefined;

/** Everyday words that sound like a brand name. */
const NOT_NAMES = new Set('মিরপুর ওষুধ ঔষধ বছর বছরের তারিখ তারিখে অন্তত মিনিট মিনিটের সিরিয়াল সিরিয়ালে পায়খানা প্রেসার বয়স ওজন জ্বর পালস সুগার'.split(' ').map(foldBangla));

function medicinesIn(h: Heard, raw: string[], lookup?: MedicineLookup) {
  const hits: { name: string; from: number; to: number }[] = [];
  const taken = (from: number, to: number) => hits.some((x) => from < x.to && to > x.from);
  for (const [name, ...spoken] of SPOKEN_MEDICINES) for (const [from, to] of spoken.flatMap((s) => find(h, s))) if (!taken(from, to)) hits.push({ name, from, to });
  if (raw.length === h.words.length) for (let i = 0; i < raw.length; i++) {
    if (taken(i, i + 1) || isForm(h.words[i]) || numberAt(h.words, i)) continue;
    // An unlisted name counts only where a medicine is clearly being named: after "ট্যাবলেট", or before a strength.
    const named = isForm(h.words[i - 1]) && !isOrdered(h.words[i]) && !isTaking(h.words[i]) && h.words[i].length > 2;
    if (NOT_NAMES.has(h.words[i])) continue;
    const match = named || dosing(h.words.slice(i + 1, i + 4)).strength ? lookup?.(raw[i]) : undefined;
    if (match || (named && dosing(h.words.slice(i + 1, i + 14)).frequency)) hits.push({ name: match || raw[i], from: i, to: i + 1 });
  }
  hits.sort((a, b) => a.from - b.from);
  const medicines: HeardMedicine[] = [];
  const taking: string[] = [];
  hits.forEach((x, i) => {
    const words = h.words.slice(x.to, Math.min(x.to + 18, hits[i + 1]?.from ?? h.words.length));
    // "নাপা খাইছি" is the patient's story; "নাপা খাবেন না" is a warning.
    const own = words.findIndex((w) => isTaking(w));
    const order = words.findIndex((w) => isOrdered(w));
    if (own >= 0 && own < 6 && (order < 0 || own < order)) return void taking.push(x.name);
    if (order >= 0 && NO.has(words[order + 1])) return;
    const d = dosing(words);
    if (order < 0 && !d.frequency) return;
    const old = medicines.find((m) => m.spoken === x.name);
    if (!old) medicines.push({ spoken: x.name, ...d });
    else for (const k of ['strength', 'dose', 'frequency', 'duration', 'instructions'] as const) old[k] = d[k] || old[k];
  });
  return { medicines, taking: [...new Set(taking)] };
}

/** Pain said of a body part in any wording, unless it was denied. */
function pains(h: Heard) {
  const pain = PAIN.flatMap((p) => find(h, p)).filter(([, to]) => !denied(h, to));
  const parts = BODY.flatMap(([name, ...spoken]) => spoken.flatMap((s) => find(h, s)).map(([from, to]) => ({ name, from, to })));
  return pain.flatMap(([from, to]) => {
    const near = parts.filter((x) => x.to <= from && from - x.to <= 3).sort((a, b) => b.from - a.from)[0];
    return near ? [{ name: near.name, from: near.from, to }] : [];
  });
}

const words = (n: string[]) => (n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`);
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export function possibleFrom(complaints: string[], age: number | null): Possible[] {
  const has = new Set(complaints.map((c) => c.split(' for ')[0]));
  return CONSIDER.flatMap((r) => {
    const any = (r.any ?? []).filter((x) => has.has(x));
    if (!r.all.every((x) => has.has(x)) || any.length < (r.some ?? 0) || r.not?.some((x) => has.has(x)) || (r.minAge && (age ?? 0) < r.minAge)) return [];
    return [{ name: r.name, why: words([...r.all, ...any].map(lower)) }];
  }).slice(0, 3);
}
const BANGLA_STOP = starting('আপনার আমার বয়স বায়স বায়োস বয়োস আর কি কী আছে আচ্ছা ঠিক ওকে তো আমি বাসা থাকি কত হ্যালো স্যার বলেন বলুন সমস্যা কোথা এখন তাহলে ডাক্তার নাম');
/** Whose name was asked, when it is not the patient's. */
const isOther = starting('বাবা মা স্বামী স্ত্রী ছেলে মেয়ে ডাক্তার ওষুধ ঔষধ রোগের পরীক্ষা');
const NAME_LEAD = starting('জি হ্যাঁ হ্যা হচ্ছে হল হইল হইতেছে হছে স্যার ম্যাডাম আমার');

const ALL_TESTS = Object.values(TESTS).flat();
export const TEST_NAMES = ALL_TESTS.map(([n]) => n);

const LABEL = /^\s*(Doctor|Patient)\s*:/;
export function understand(labelled: string, lookup?: MedicineLookup): Understood {
  const rows = labelled.split('\n');
  const text = rows.map((l) => l.replace(LABEL, '')).join('\n');
  const h = prepare(text);
  // A patient who mentions a test or advice is telling a story, not ordering it.
  const orders = rows.some((l) => /^\s*Patient\s*:/.test(l)) ? prepare(rows.filter((l) => !/^\s*Patient\s*:/.test(l)).map((l) => l.replace(LABEL, '')).join('\n')) : h;
  const times = spans(h.words);
  const complaints = found(h, COMPLAINTS);
  for (const x of pains(h)) if (!complaints.some((c) => c.name === x.name)) complaints.push(x);
  complaints.sort((a, b) => a.from - b.from);
  // Duration belongs to the complaint when it is said close by with "ধরে", "থেকে" or "যাবত".
  const lasting = times.filter((t) => complaints.some((c) => t.from >= c.to && t.from - c.to <= 2 && !isAfter(h.words[t.to]) && !isOrdered(h.words[t.to])) || said(h, t.to, t.to + 2, /^(ধরে|জাবত|জাবৎ|থেকে|হল|হলো|হয়ে)/));
  // It belongs to the nearest complaint, and to others only when they are listed together: "জ্বর আর কাশি তিন দিন ধরে".
  const together = (a: { to: number }, b: { from: number }) => h.words.slice(a.to, b.from).every((w) => /^(আর|এবং|ও|সাথে|সংগে)$/.test(w));
  const during: (string | undefined)[] = complaints.map(() => undefined);
  const gap = (t: Span, c: { from: number; to: number }) => (t.from >= c.to ? t.from - c.to : c.from >= t.to ? (c.from - t.to) * 1.01 : 0);
  for (const t of lasting) {
    const at = complaints.map((c, i) => [gap(t, c), i] as const).filter(([d]) => d <= 8).sort((a, b) => a[0] - b[0])[0]?.[1];
    if (at === undefined) continue;
    let [from, to] = [at, at];
    while (from > 0 && together(complaints[from - 1], complaints[from])) from--;
    while (to < complaints.length - 1 && together(complaints[to], complaints[to + 1])) to++;
    for (let i = from; i <= to; i++) during[i] ??= t.text;
  }
  const withTime = complaints.map((c, i) => (during[i] ? `${c.name} for ${during[i]}` : c.name));
  const back = times.find((t) => said(h, t.to, t.to + 2, /^(পর|পরে)$/) && said(h, t.to, t.to + 6, /^(আস|দেখা|দেখিয়ে|ফলোআপ|জোগাজোগ)/));

  const vitals: string[] = [];
  for (const [w, to] of ['প্রেসার', 'রক্তচাপ', 'ব্লাড প্রেসার'].flatMap((p) => find(h, p))) {
    for (let i = to; i < Math.min(to + 5, h.words.length); i++) {
      const top = numberAt(h.words, i);
      if (!top) continue;
      let j = i + top[1];
      if (/^(বাই|বা|আর|উপর|নিচে)/.test(h.words[j] ?? '')) j++;
      const low = numberAt(h.words, j);
      if (top[0] >= 70 && top[0] <= 260 && low && low[0] >= 30 && low[0] <= 150 && low[0] < top[0]) vitals.push(`BP: ${top[0]}/${low[0]} mmHg`);
      break;
    }
    if (vitals.length) break;
    void w;
  }
  const single = (phrases: string[], label: string, unit: string, min: number, max: number) => {
    for (const [, to] of phrases.flatMap((p) => find(h, p))) for (let i = to; i < Math.min(to + 4, h.words.length); i++) {
      const n = numberAt(h.words, i);
      if (!n) continue;
      if (n[0] >= min && n[0] <= max && !UNITS.some(([r]) => r.test(h.words[i + n[1]] ?? ''))) return void vitals.push(`${label}: ${n[0]} ${unit}`);
      break;
    }
  };
  single(['পালস', 'নাড়ি'], 'Pulse', '/min', 30, 220);
  single(['জ্বর', 'তাপমাত্রা', 'টেম্পারেচার'], 'Temp', '°F', 95, 108);
  single(['ওজন', 'ওয়েট'], 'Weight', 'kg', 2, 250);
  single(['অক্সিজেন', 'স্যাচুরেশন'], 'SpO₂', '%', 50, 100);

  const split = (t: string) => t.split(/\s+/).filter((w) => foldBangla(w));
  let name = '';
  const raw = split(text);
  if (raw.length === h.words.length) {
    // "আমার নাম ..." first; otherwise the answer to "আপনার নাম কি".
    const asked = ['নাম কি', 'নাম কী', 'নাম বলেন', 'নাম বলুন', 'নামটা বলেন', 'নামটা কি', 'নাম টা বলেন'].flatMap((p) => find(h, p)).filter(([from]) => !isOther(h.words[from - 1]));
    for (const [, to] of [...find(h, 'আমার নাম'), ...find(h, 'রোগীর নাম'), ...asked]) {
      let i = to;
      while (NAME_LEAD(h.words[i]) || /^নাম/.test(h.words[i] ?? '')) i++;
      const parts: string[] = [];
      while (parts.length < 3 && h.words[i] && !BANGLA_STOP(h.words[i]) && !numberAt(h.words, i)) parts.push(raw[i++].replace(/[।,?!]/g, ''));
      if (parts.length) { name = parts.join(' '); break; }
    }
  }
  let age: number | null = null;
  for (const [from, to] of find(h, 'বয়স')) {
    for (let i = to; i < Math.min(to + 7, h.words.length) && age === null; i++) {
      const n = numberAt(h.words, i);
      if (n && n[0] > 0 && n[0] <= 120 && !/^(মাস|দিন)/.test(h.words[i + n[1]] ?? '')) age = n[0];
    }
    // "পঁয়তাল্লিশ বছর বয়স"
    const before = times.find((t) => t.to === from && t.text.includes('year'));
    if (age === null && before) age = parseInt(before.text);
  }
  const says = (...p: string[]) => p.some((x) => find(h, x).length > 0);
  const gender = says('আমি ছেলে', 'আমি পুরুষ') ? 'Male' : says('আমি মেয়ে', 'আমি মহিলা', 'মাসিক', 'গর্ভবতী') || /(বেগম|খাতুন|বিবি|বানু)$/.test(name) ? 'Female' : '';
  let phone = '';
  for (const [, to] of ['ফোন', 'মোবাইল', 'নাম্বার', 'নম্বর'].flatMap((p) => find(h, p))) {
    let digits = '';
    for (let i = to; i < Math.min(to + 20, h.words.length) && digits.length < 11; i++) {
      const w = asciiDigits(h.words[i]);
      const twice = h.words[i] === foldBangla('ডাবল') ? numberAt(h.words, i + 1) : null;
      if (twice) { digits += String(twice[0]).repeat(2); i++; } else if (/^\d+$/.test(w)) digits += w; else { const n = numberAt(h.words, i); if (n && n[0] < 100) digits += n[0]; else if (digits) break; }
    }
    if (/^01\d{9}$/.test(digits)) { phone = digits; break; }
  }
  const weight = vitals.find((v) => v.startsWith('Weight: '));
  const patient: HeardPatient = { name, age, gender, phone, weightKg: weight ? parseInt(weight.slice(8)) : null };
  const orderText = rows.filter((l) => !/^\s*Patient\s*:/.test(l)).map((l) => l.replace(LABEL, '')).join('\n');
  const { medicines } = medicinesIn(orders, split(orders === h ? text : orderText), lookup);
  const { taking } = medicinesIn(h, raw, lookup);
  const history = found(h, HISTORY).map((x) => x.name);
  const who = [age !== null && `${age}-year-old`, gender ? gender.toLowerCase() : age !== null && 'patient'].filter(Boolean).join(' ') || 'Patient';
  const gist = !withTime.length ? '' : [
    `${who[0].toUpperCase()}${who.slice(1)} with ${words(withTime.map(lower))}.`, history.length && `Known ${words(history.map(lower))}.`, vitals.length && `${vitals.join(', ')}.`,
  ].filter(Boolean).join(' ');

  const allergyAt = ['এলার্জি', 'অ্যালার্জি', 'এলারজি'].flatMap((p) => find(h, p))[0];
  return {
    complaints: withTime,
    history, habits: found(h, HABITS).map((x) => x.name),
    tests: found(orders, ALL_TESTS).map((x) => x.name),
    advice: found(orders, ADVICE.map(([, bn, ...spoken]) => [bn, bn, ...spoken] as Term), true).map((x) => x.name),
    vitals,
    followUp: back ? `After ${back.text}` : '',
    allergy: allergyAt && !denied(h, allergyAt[1]) ? 'Mentioned: ask what to' : '',
    medicines, taking, patient, gist, possible: possibleFrom(withTime, age),
  };
}

/** Summary fields that can be filled from words alone. */
export function summaryFrom(text: string): Partial<Record<SummaryKey, string>> {
  const u = understand(text);
  const plan = [u.tests.length && `Tests: ${u.tests.join(', ')}`, u.advice.length && `Advice: ${u.advice.join('; ')}`, u.followUp && `Follow-up: ${u.followUp}`].filter(Boolean).join('\n');
  const out: Partial<Record<SummaryKey, string>> = {
    chiefComplaint: u.complaints.join('\n'), pastHistory: u.history.join(', '), medicationHistory: u.taking.join(', '), familyHistory: u.habits.join(', '), allergies: u.allergy, vitals: u.vitals.join('\n'), plan,
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
}

export type VoiceKind = 'text' | 'tests' | 'complaints' | 'advice' | 'history' | 'number' | 'phone' | 'frequency' | 'duration' | 'instructions' | 'followUp' | 'dose' | 'medicine' | 'vital' | 'gender' | 'date' | 'pastDate' | 'time' | 'email' | 'choice';

/**
 * Turns dictated words into what a particular field expects.
 * Free text keeps unknown words; numbers, readings and dosing return '' rather than guess.
 */
export function tidySpoken(text: string, kind: VoiceKind): string {
  const clean = text.trim();
  if (!clean || kind === 'text' || kind === 'medicine') return clean;
  const { words } = prepare(clean);
  const time = spans(words)[0];
  const nums: number[] = [];
  for (let i = 0; i < words.length;) { const n = numberAt(words, i); if (n) { nums.push(n[0]); i += n[1]; } else i++; }
  const u = () => understand(clean);
  switch (kind) {
    case 'tests': return u().tests.join('\n') || clean;
    case 'complaints': return u().complaints.join('\n') || clean;
    case 'advice': return u().advice.join('\n') || clean;
    case 'history': return u().history.join(', ') || clean;
    case 'number': return nums.length ? String(nums[0]) : asciiDigits(clean).match(/\d+(\.\d+)?/)?.[0] ?? '';
    case 'phone': return nums.join('') || asciiDigits(clean).replace(/[^\d+]/g, '');
    case 'vital': return nums.length > 1 ? `${nums[0]}/${nums[1]}` : nums.length ? String(nums[0]) : '';
    case 'date': case 'pastDate': return spokenDate(clean, kind === 'pastDate');
    case 'time': return spokenTime(clean);
    case 'email': return spokenEmail(clean);
    case 'gender': return /মেয়ে|মহিলা|নারি|ফিমেল|female/.test(foldBangla(clean)) ? 'Female' : /ছেলে|পুরুস|মেল|male/.test(foldBangla(clean)) ? 'Male' : '';
    case 'duration': return /চলবে|চলতে/.test(foldBangla(clean)) ? 'চলবে' : time?.text ?? '';
    case 'followUp': return time ? `After ${time.text}` : clean;
    case 'frequency': {
      // "এক শূন্য এক" is the 1+0+1 pattern read aloud.
      if (nums.length >= 3 && nums.length <= 4 && nums.every((n) => n <= 4)) return nums.join('+');
      const times = words.findIndex((w, i) => numberAt(words, i) !== null && /^বার/.test(words[i + 1] ?? ''));
      const n = times >= 0 ? numberAt(words, times)![0] : /একবার/.test(words.join(' ')) ? 1 : /(দুইবার|দুবার)/.test(words.join(' ')) ? 2 : /তিনবার/.test(words.join(' ')) ? 3 : /চারবার/.test(words.join(' ')) ? 4 : 0;
      if (n) return n === 1 ? 'Once daily' : `${n} times daily`;
      // "সকালে রাতে" is morning and night.
      const parts = [/^সকাল/, /^দুপুর/, /^রাত/].map((r) => (words.some((w) => r.test(w)) ? 1 : 0));
      return parts.some(Boolean) ? parts.join('+') : '';
    }
    default: return clean;
  }
}

/* Medicine names are English, but the free engine writes them in Bangla letters: compare by sound. */
const SOUNDS: Record<string, string> = { ক: 'k', খ: 'k', গ: 'g', ঘ: 'g', চ: 's', ছ: 's', জ: 'j', ঝ: 'j', ট: 't', ঠ: 't', ড: 'd', ঢ: 'd', ত: 't', থ: 't', দ: 'd', ধ: 'd', ন: 'n', প: 'p', ফ: 'f', ব: 'b', ভ: 'b', ম: 'm', র: 'r', ল: 'l', স: 's', হ: 'h', 'ং': 'n', 'ড়': 'r', এ: 'e', ই: 'e', ঈ: 'e', আ: 'a', অ: 'a', ও: 'o', উ: 'o', 'ি': 'e', 'া': 'a', 'ে': 'e', 'ো': 'o', 'ু': 'o', 'ৌ': 'o', 'ৈ': 'e', 'য়': 'e' };
export const isBangla = (s: string) => /[\u0980-\u09ff]/.test(s);
/** A rough sound code that is the same for "Napa" and "নাপা". Vowels are kept only at the start. */
export function soundKey(s: string): string {
  const latin = isBangla(s)
    ? foldBangla(s).replace(/ড়|য়/g, (c) => SOUNDS[c]).replace(/কস/g, 'ks').replace(/[\u0980-\u09ff]/g, (c) => SOUNDS[c] ?? '')
    : s.toLowerCase().replace(/ph/g, 'f').replace(/ch|sh/g, 's').replace(/c(?=[eiy])/g, 's').replace(/ck|c|q/g, 'k').replace(/x/g, 'ks').replace(/z/g, 'j').replace(/g(?=[eiy])/g, 'j').replace(/[vw]/g, 'b').replace(/th/g, 't').replace(/[iy]/g, 'e').replace(/u/g, 'o');
  const letters = latin.replace(/[^a-z]/g, '');
  return (letters[0] ?? '') + letters.slice(1).replace(/[aeoh]/g, '').replace(/(.)\1+/g, '$1');
}
/** Products that sound like the spoken name, closest first. */
export function soundsLike<T extends Pick<Medicine, 'brand' | 'generic'>>(spoken: string, list: T[], take = 8): T[] {
  const key = soundKey(spoken);
  if (key.length < 2) return [];
  const score = (name: string) => {
    const k = soundKey(name);
    if (!k) return 9;
    if (k === key) return 0;
    if (key.length >= 3 && (k.startsWith(key) || (k.length >= 3 && key.startsWith(k)))) return 1;
    return key.length >= 4 && k.length >= 4 && near(k, key) ? 2 : 9;
  };
  return list.map((m) => [Math.min(score(m.brand), score(m.generic) + 0.5), m] as const).filter(([n]) => n < 3).sort((a, b) => a[0] - b[0]).slice(0, take).map(([, m]) => m);
}
