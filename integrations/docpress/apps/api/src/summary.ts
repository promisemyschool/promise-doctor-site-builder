import { Heard, HeardMedicine, HeardPatient, Medication, PrescriptionContent, ROUTED, SUMMARY_FIELDS, Said, Summary, emptyContent, emptyMedication, fillContent, fillMedicines, correct, markUnsure, newParts, strengthDiffers } from '@docpress/shared';
import { newPrescriptionData } from './rx-data';
import { type Draft, follow, summarize } from './ai';
import { visible } from './catalog';
import { db, serial } from './core';

/** Merges a draft into the case summary. Returns whether anything changed. */
export function fillSummary(id: string, draft: Draft, summarizedAt?: Date): Promise<boolean> {
  return serial(`sum:${id}`, async () => {
    const s = await db.session.findUniqueOrThrow({ where: { id } });
    if (s.status !== 'OPEN') return false;
    const summary = s.summary as Summary;
    let changed = false;
    for (const [key] of SUMMARY_FIELDS) {
      const next = draft[key];
      const cur = summary[key];
      if (!next?.value || next.value === cur?.value || next.value === cur?.suggestion) continue;
      // Doctor-edited text is never overwritten; only what is new is shown below it.
      if (cur?.source === 'doctor') {
        const fresh = newParts(next.value, cur.value, cur.known ?? '');
        if (!fresh || fresh === cur.suggestion) continue;
        summary[key] = { ...cur, suggestion: fresh };
      }
      else summary[key] = { value: next.value, uncertain: next.uncertain, source: 'ai', rev: (cur?.rev ?? 0) + 1 };
      changed = true;
    }
    if (changed || summarizedAt) await db.session.update({ where: { id }, data: { summary: summary as object, ...(summarizedAt ? { summarizedAt } : {}), ...(changed ? { summaryApprovedAt: null } : {}) } });
    return changed;
  });
}

/**
 * The row for a medicine that was named. Product details come only from the doctor's own list, and only when the
 * name is exactly the same and leaves no choice; otherwise the row holds just what was said.
 */
async function rowFor(doctorId: string, m: HeardMedicine): Promise<HeardMedicine & { row: Medication }> {
  const said = { ...emptyMedication(), brand: m.spoken.trim(), strength: m.strength, dose: m.dose, frequency: m.frequency, duration: m.duration, instructions: m.instructions };
  const products = said.brand ? await db.medicine.findMany({ where: { ...(await visible(doctorId)), brand: { equals: said.brand, mode: 'insensitive' } }, take: 30 }) : [];
  const fit = m.strength ? products.filter((p) => !strengthDiffers(m.strength, p.strength)) : [];
  if (fit.length === 1) return { ...m, row: { ...said, brand: fit[0].brand, generic: fit[0].generic, strength: fit[0].strength, form: fit[0].form } };
  const generics = new Set(products.map((p) => p.generic));
  return { ...m, row: { ...said, brand: products[0]?.brand ?? said.brand, generic: generics.size === 1 ? products[0].generic : '' } };
}

const joinPatient = (a?: HeardPatient, b?: HeardPatient): HeardPatient | undefined => (a && b ? { name: b.name || a.name, age: b.age ?? a.age, gender: b.gender || a.gender, phone: b.phone || a.phone, weightKg: b.weightKg ?? a.weightKg } : b ?? a);

/**
 * Puts what was said where it belongs in the first draft: complaints, readings, tests, medicines, advice and follow-up.
 * Patient details, the running summary and possible diagnoses are kept beside it for the doctor to use.
 * "live" entries come from words the engine heard on the fly; "checked" ones from the recording, and take back live entries that were wrong ("settled" when nothing is left to hear).
 * Finalized prescriptions and amendments are never touched. Returns whether anything changed.
 */
export function fillDraft(id: string, said: Said, from?: 'live' | 'checked' | 'settled'): Promise<boolean> {
  return serial(`rx:${id}`, async () => {
    for (let attempt = 0; attempt < 4; attempt++) {
      const s = await db.session.findUniqueOrThrow({ where: { id }, include: { prescriptions: { orderBy: { version: 'desc' }, take: 1 } } });
      const rx = s.prescriptions[0];
      if (s.status !== 'OPEN' || (rx && (rx.status !== 'DRAFT' || rx.version > 1))) return false;
      const before = (rx?.heard as unknown as Heard) ?? {};
      const start = (rx?.content as unknown as PrescriptionContent) ?? emptyContent();
      const fixed = from === 'checked' || from === 'settled' ? correct(start, before, said, from === 'settled') : { content: start, heard: before, changed: false };
      const listed = fillContent(fixed.content, fixed.heard, said.items);
      const r = fillMedicines(listed.content, listed.heard, await Promise.all((said.medicines ?? []).slice(0, 20).map((m) => rowFor(s.doctorId, m))));
      r.heard = { ...r.heard, patient: joinPatient(before.patient, said.patient), gist: said.gist || before.gist, possible: said.possible ?? before.possible };
      if (from === 'live') r.heard = markUnsure(before, r.heard);
      const touched = fixed.changed || listed.changed || r.changed;
      // Fields never set are left out, so that an unchanged draft compares equal.
      const beside = (h: Heard) => JSON.stringify([h.patient ?? null, h.gist ?? '', h.possible ?? []].map((x) => (x && !Array.isArray(x) && typeof x === 'object' ? [x.name, x.age, x.gender, x.phone, x.weightKg] : Array.isArray(x) ? x.map((p) => [p.name, p.why]) : x)));
      if (!touched && beside(before) === beside(r.heard) && (before.unsure ?? []).length === (r.heard.unsure ?? []).length) return false;
      if (!rx) { await db.prescription.create({ data: { ...newPrescriptionData(id, 1, r.content), heard: r.heard as object } }); return true; }
      // Only when nobody saved in between; otherwise look again.
      const done = await db.prescription.updateMany({ where: { id: rx.id, status: 'DRAFT', revision: rx.revision }, data: { content: r.content as object, heard: r.heard as object, ...(!touched ? {} : { revision: { increment: 1 } }) } });
      if (done.count) return true;
    }
    return false;
  });
}

/** What the model needs to know before it reads more: the case so far, and what the doctor has written. */
async function soFar(id: string) {
  const s = await db.session.findUniqueOrThrow({ where: { id }, select: { summary: true, status: true, prescriptions: { where: { version: 1 }, select: { heard: true } } } });
  const heard = (s.prescriptions[0]?.heard ?? {}) as unknown as Heard;
  const summary = s.summary as Summary;
  const edited = Object.fromEntries(Object.entries(summary).filter(([, f]) => f.source === 'doctor').map(([k, f]) => [k, [f.value, f.known].filter(Boolean).join('\n')]));
  return {
    open: s.status === 'OPEN',
    noted: { ...Object.fromEntries(ROUTED.map((k) => [k, heard[k] ?? []])), medicines: (heard.medicines ?? []).map((m) => m.spoken) },
    edited,
    summary: Object.fromEntries(Object.entries(summary).filter(([, f]) => f.source === 'ai').map(([k, f]) => [k, f.value])),
    beside: { patient: heard.patient, gist: heard.gist, possible: heard.possible },
  };
}

/** One paid update at a time for each visit, so an older answer never lands on a newer one. */
const inTurn = <T>(id: string, job: () => Promise<T>) => serial(`fields:${id}`, job);

/** Reads the whole conversation again and rewrites the fields. "settled" means nothing is still waiting to be transcribed. */
export const rewriteFields = (id: string, transcript: string, settled: boolean) => inTurn(id, async () => {
  const startedAt = new Date();
  const c = await soFar(id);
  if (!c.open) return;
  const u = await summarize(transcript, c.noted, c.edited);
  await fillDraft(id, u.said, settled ? 'settled' : 'checked');
  await fillSummary(id, u.draft, startedAt);
});

/** Updates only the fields that new words are about, joining them with what is already there. Returns whether anything changed. */
export const followFields = (id: string, before: string, words: string) => inTurn(id, async () => {
  const c = await soFar(id);
  if (!c.open) return false;
  const u = await follow(before, words, c);
  const drafted = await fillDraft(id, u.said, 'live');
  return (await fillSummary(id, u.draft)) || drafted;
});
