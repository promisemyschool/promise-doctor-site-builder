import { bdDay } from './desk';
import { asciiDigits, foldBangla, near, numberAt } from './listen';

/* Turns speech into what date, time, email and choice fields accept. Each returns '' rather than guess. */

const wordsOf = (s: string) => foldBangla(s).split(/\s+/).filter(Boolean);
const starts = (w: string, list: string[]) => list.some((x) => w.startsWith(foldBangla(x)));
const MONTHS = [['জানুয়ারি', 'jan'], ['ফেব্রুয়ারি', 'feb'], ['মার্চ', 'mar'], ['এপ্রিল', 'apr'], ['মে', 'may'], ['জুন', 'jun'], ['জুলাই', 'jul'], ['আগস্ট', 'অগাস্ট', 'aug'], ['সেপ্টেম্বর', 'sep'], ['অক্টোবর', 'oct'], ['নভেম্বর', 'nov'], ['ডিসেম্বর', 'dec']];
/** Sunday first, as in Date.getUTCDay(). */
const WEEKDAYS = [['রবি', 'রোববার', 'sun'], ['সোমবার', 'mon'], ['মঙ্গল', 'tue'], ['বুধ', 'wed'], ['বৃহস্পতি', 'thu'], ['শুক্র', 'জুম্মা', 'fri'], ['শনি', 'sat']];

const numbers = (words: string[]) => { const out: { n: number; at: number; next: string }[] = []; for (let i = 0; i < words.length;) { const x = numberAt(words, i); if (x) { out.push({ n: x[0], at: i, next: words[i + x[1]] ?? '' }); i += x[1]; } else i++; } return out; };

/** "আগামীকাল", "শুক্রবার", "সাত দিন পর", "পনেরো জানুয়ারি" or "15 January" as YYYY-MM-DD. "back" reads an unclear day as past. */
export function spokenDate(text: string, back = false, today = bdDay()): string {
  const iso = asciiDigits(text).match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return iso[0];
  const words = wordsOf(text);
  const now = Date.parse(today);
  const day = (n: number) => new Date(now + n * 86_400_000).toISOString().slice(0, 10);
  const has = (...list: string[]) => words.some((w) => starts(w, list));
  const past = has('গত', 'আগে', 'last', 'ago') || (back && !has('আগামি', 'পরে', 'next'));
  const nums = numbers(words);
  const span = nums.find((x) => starts(x.next, ['দিন', 'সপ্তা', 'day', 'week']));
  if (span) return day(span.n * (starts(span.next, ['সপ্তা', 'week']) ? 7 : 1) * (past ? -1 : 1));
  const month = MONTHS.findIndex((m) => words.some((w) => (w === foldBangla(m[0]) || m.slice(1).some((x) => w.startsWith(foldBangla(x))) || (m[0].length > 3 && w.startsWith(foldBangla(m[0]).slice(0, -1))))));
  const date = nums.find((x) => x.n >= 1 && x.n <= 31);
  if (month >= 0 || (date && has('তারিখ'))) {
    if (!date) return '';
    const [y, m] = today.split('-').map(Number);
    const said = nums.find((x) => x.n > 1900 && x.n < 2200)?.n;
    const make = (yy: number, mm: number) => { const d = new Date(Date.UTC(yy, mm, date.n)); return d.getUTCDate() === date.n ? d.toISOString().slice(0, 10) : ''; };
    if (said) return month >= 0 ? make(said, month) : '';
    const first = make(y, month >= 0 ? month : m - 1);
    // Without a year, the nearest one ahead, or behind when looking back.
    if (month >= 0) return past ? (first > today ? make(y - 1, month) : first) : first < today ? make(y + 1, month) : first;
    return past ? (first > today || !first ? make(y, m - 2) : first) : first < today ? make(y, m) : first;
  }
  if (has('পরশু')) return day(past ? -2 : 2);
  if (has('গতকাল', 'yesterday')) return day(-1);
  if (has('আগামিকাল', 'কালকে', 'tomorrow') || words.includes(foldBangla('কাল'))) return day(back && !has('আগামি') ? -1 : 1);
  if (has('আজ', 'today')) return today;
  const weekday = WEEKDAYS.findIndex((d) => has(...d));
  if (weekday < 0) return '';
  const ahead = (weekday - new Date(now).getUTCDay() + 7) % 7;
  return day(past ? (ahead || 7) - 7 : ahead);
}

/** "বিকাল সাড়ে পাঁচটা", "পাঁচটা ত্রিশ" or "5:30 pm" as HH:MM. Without a part of the day, chamber hours are assumed: 7 to 11 is morning unless said. */
export function spokenTime(text: string): string {
  const words = wordsOf(text).map((w) => w.replace(/টা(\u09df|র)?$/, '') || w);
  const typed = asciiDigits(text).match(/(\d{1,2})[:.](\d{2})/);
  const nums = numbers(words);
  let h = typed ? Number(typed[1]) : nums[0]?.n;
  if (h === undefined || h > 23) return '';
  let m = typed ? Number(typed[2]) : nums[1]?.n ?? 0;
  const has = (...list: string[]) => words.some((w) => starts(w, list));
  if (has('সাড়ে')) m = 30;
  else if (has('সোয়া')) m = 15;
  else if (has('পৌনে')) { m = 45; h = h === 1 ? 12 : h - 1; }
  if (m > 59) return '';
  const later = has('বিকাল', 'বিকেল', 'সন্ধ্যা', 'রাত', 'দুপুর', 'evening', 'afternoon', 'night') || /\bp\.?\s?m\b/i.test(text);
  const early = has('সকাল', 'ভোর', 'morning') || /\ba\.?\s?m\b/i.test(text);
  if (h < 12 && (later ? !(has('রাত') && h < 4) : !early && h < 7)) h += 12;
  else if (h === 12 && (early || (has('রাত') && later))) h = 0;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** "rahim at gmail dot com". Only a complete address is accepted. */
export function spokenEmail(text: string): string {
  const s = asciiDigits(text).toLowerCase()
    .replace(/\s*(\bat the rate( of)?\b|\bat\b|অ্যাট( দ্য রেট)?|এট( দা রেট)?|@)\s*/g, '@').replace(/\s*(\bdot\b|ডট|\.)\s*/g, '.').replace(/\s*(\bunderscore\b|আন্ডারস্কোর)\s*/g, '_').replace(/\s*(\bdash\b|\bhyphen\b|ড্যাশ|হাইফেন)\s*/g, '-')
    .replace(/জি\s?মেইল|জিমেল/g, 'gmail').replace(/ইয়াহু|ইয়াহু/g, 'yahoo').replace(/আউটলুক/g, 'outlook').replace(/হট\s?মেইল/g, 'hotmail').replace(/কম(?=\s*[।.]?\s*$)/, 'com').replace(/\s+/g, '').replace(/[।.,]+$/, '');
  return /^[a-z0-9._+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s) ? s : '';
}

/** Bangla for choices whose labels are written in English. */
const CHOICES: Record<string, string[]> = {
  male: ['ছেলে', 'পুরুষ', 'মেল'], female: ['মেয়ে', 'মহিলা', 'নারী', 'ফিমেল'], other: ['অন্য'], 'new patient': ['নতুন', 'নিউ', 'প্রথম'], 'follow-up': ['ফলো', 'আবার', 'পুরান', 'পুরনো', 'পুরোনো'], 'show report': ['রিপোর্ট'],
};
/** Which of the choices was said, by its label. Null when it is not clear. */
export function spokenChoice<T>(text: string, options: { value: T; label: string }[]): T | null {
  const said = foldBangla(text).replace(/\s+/g, ' ').trim();
  const words = said.split(' ');
  if (!said) return null;
  const hit = options.filter(({ label }) => {
    const l = foldBangla(label);
    return l && l !== '–' && (words.join(' ') === l || (l.length > 2 && ` ${said} `.includes(` ${l} `)) || CHOICES[label.toLowerCase()]?.map(foldBangla).some((x) => words.some((w) => w.startsWith(x) || (x.length > 5 && near(w.slice(0, x.length), x)))));
  });
  return hit.length === 1 ? hit[0].value : null;
}
