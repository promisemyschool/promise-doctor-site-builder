import { MedicineLookup, isBangla, soundKey } from '@docpress/shared';
import { visible } from './catalog';
import { db } from './core';

const FRESH_MS = 60_000;
const cache = new Map<string, { at: number; names: Map<string, string> }>();

/** After the doctor's list changed. */
export const forgetMedicines = (doctorId: string) => cache.delete(doctorId);

/** Names from the doctor's medicine list by sound, because the free engine writes them in Bangla letters. */
export async function medicineLookup(doctorId: string): Promise<MedicineLookup> {
  let c = cache.get(doctorId);
  if (!c || Date.now() - c.at > FRESH_MS) {
    const names = new Map<string, string>();
    const rows = await db.medicine.findMany({ where: await visible(doctorId), distinct: ['brand', 'doctorId'], select: { brand: true, doctorId: true } });
    // The doctor's own medicines come first: a sound-alike in the big shared list does not make them doubtful.
    for (const own of [true, false]) {
      const taken = new Set(names.keys());
      for (const { brand } of rows.filter((r) => !!r.doctorId === own)) {
        const key = soundKey(brand);
        // Names that sound alike are not guessed between: the word is kept as heard.
        if (key.length >= 3 && !taken.has(key)) names.set(key, names.has(key) && names.get(key)!.toLowerCase() !== brand.toLowerCase() ? '' : brand);
      }
    }
    if (cache.size > 200) cache.clear();
    cache.set(doctorId, (c = { at: Date.now(), names }));
  }
  const { names } = c;
  return (word) => (isBangla(word) && names.get(soundKey(word))) || undefined;
}
