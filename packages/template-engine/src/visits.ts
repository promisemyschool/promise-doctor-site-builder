import type { SiteLocale } from './i18n';

/** One weekly opening: day 0 is Sunday, times are "HH:MM" in Bangladesh. */
export type ChamberHours = { day: number; open: string; close: string };
export type VisitChamber = { name?: string; hours?: ChamberHours[]; closedDates?: string[] };
export type Visit = { date: string; day: number; inDays: number; open: string; close: string; now: boolean; chamber: string };

/** Bangladesh weeks start on Saturday. */
export const BD_WEEK = [6, 0, 1, 2, 3, 4, 5];

export function minutesOf(time: string) {
  const [h, m] = time.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Bangladesh wall clock. The country keeps UTC+6 all year. */
export function dhakaClock(at: number) {
  const d = new Date(at + 6 * 3600_000);
  return { date: d.toISOString().slice(0, 10), day: d.getUTCDay(), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

/** The next openings from `at`, soonest first, leaving out dates the chamber marked closed. */
export function upcomingVisits(chambers: VisitChamber[], at: number, limit = 1): Visit[] {
  const today = dhakaClock(at);
  const found: Visit[] = [];
  for (let inDays = 0; inDays < 28 && found.length < limit; inDays += 1) {
    const { date, day } = dhakaClock(at + inDays * 86_400_000);
    const visits = chambers
      .filter((c) => !c.closedDates?.includes(date))
      .flatMap((c) =>
        (c.hours ?? [])
          .filter((h) => h.day === day && (inDays > 0 || minutesOf(h.close) > today.minutes))
          .map((h) => ({
            date,
            day,
            inDays,
            open: h.open,
            close: h.close,
            now: inDays === 0 && minutesOf(h.open) <= today.minutes,
            chamber: c.name || '',
          })),
      )
      .sort((a, b) => minutesOf(a.open) - minutesOf(b.open));
    found.push(...visits);
  }
  return found.slice(0, limit);
}

export function localDigits(text: string | number, locale: SiteLocale) {
  const s = String(text);
  return locale === 'bn' ? s.replace(/\d/g, (n) => '০১২৩৪৫৬৭৮৯'[Number(n)]) : s;
}

export function clockLabel(time: string, locale: SiteLocale) {
  const total = minutesOf(time);
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  const h12 = h % 12 || 12;
  const mm = String(m).padStart(2, '0');
  if (locale === 'en') return `${h12}${m ? `:${mm}` : ''} ${h >= 12 ? 'PM' : 'AM'}`;
  const part = h < 5 ? 'রাত' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকেল' : h < 20 ? 'সন্ধ্যা' : 'রাত';
  return `${part} ${localDigits(m ? `${h12}:${mm}` : `${h12}টা`, 'bn')}`;
}

const DAY_NAMES = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  bn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'],
};

export function dayLabel(day: number, inDays: number, locale: SiteLocale) {
  if (inDays === 0) return locale === 'bn' ? 'আজ' : 'Today';
  if (inDays === 1) return locale === 'bn' ? 'আগামীকাল' : 'Tomorrow';
  return DAY_NAMES[locale][day];
}
