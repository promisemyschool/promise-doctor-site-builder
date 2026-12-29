import { addLines, lines } from './catalog';
import type { Understood } from './listen';
import { soundKey } from './listen';
import type { Medication, PrescriptionContent } from './types';

/*
 * Decides where things said in a visit belong, and adds them to a draft
 * without touching anything the doctor wrote or bringing back what the doctor removed.
 */

export const ROUTED = ['chiefComplaints', 'examination', 'diagnosis', 'investigations', 'advice', 'followUp'] as const;
export type RoutedKey = (typeof ROUTED)[number];
export type Items = Partial<Record<RoutedKey, string[]>>;
export interface HeardMedicine { spoken: string; strength: string; dose: string; frequency: string; duration: string; instructions: string; /** The row this put on the sheet. */ row?: Medication }
export interface HeardPatient { name: string; age: number | null; gender: '' | 'Male' | 'Female'; phone: string; weightKg: number | null }
/** A diagnosis to consider, and the words behind it. */
export interface Possible { name: string; why: string }
/** What speech has already put in a draft, and what it understood of the patient and the case. */
export type Heard = Items & { medicines?: HeardMedicine[]; patient?: HeardPatient; gist?: string; possible?: Possible[]; /** Entries from live words that the recording has not confirmed yet, as [field, entry]. */ unsure?: [RoutedKey | 'medicines', string][] };
/** Everything understood from a conversation. */
export interface Said { items: Items; medicines?: HeardMedicine[]; patient?: HeardPatient; gist?: string; possible?: Possible[] }

export const saidFrom = (u: Understood): Said => ({ items: itemsFrom(u), medicines: u.medicines, patient: u.patient, gist: u.gist, possible: u.possible });

export const itemsFrom = (u: Understood): Items => ({
  chiefComplaints: u.complaints, examination: u.vitals, investigations: u.tests, advice: u.advice, followUp: u.followUp ? [u.followUp] : [],
});

/** Items present in both, used to skip words the live engine is still changing its mind about. */
export const steady = (a: Items, b: Items): Items => Object.fromEntries(ROUTED.map((k) => [k, (a[k] ?? []).filter((x) => b[k]?.includes(x))]));

const low = (s: string) => s.trim().toLowerCase();
/** "Fever for 3 days" and "Fever" are the same complaint; "BP: 120/80" and "BP: 130/90" the same reading. */
const subject = (k: RoutedKey, s: string) => (k === 'examination' && /^[^:]{1,20}:/.test(s) ? low(s.split(':')[0]) + ':' : low(s).split(' for ')[0]);

export function fillContent(content: PrescriptionContent, heard: Heard, items: Items): { content: PrescriptionContent; heard: Heard; changed: boolean } {
  const next = { ...content };
  const known: Heard = { ...heard };
  let changed = false;
  for (const k of ROUTED) for (const raw of items[k] ?? []) {
    const item = raw.trim();
    const seen = known[k] ?? [];
    if (!item || seen.some((x) => low(x) === low(item))) continue;
    changed = true;
    known[k] = [...seen, item];
    const isOurs = (l: string) => seen.some((x) => low(x) === low(l));
    if (k === 'diagnosis' || k === 'followUp') {
      // One value: filled when empty, or updated while it is still exactly what was heard.
      if (seen.length ? next[k] && isOurs(next[k]) : !next[k].trim()) next[k] = item;
      continue;
    }
    const about = subject(k, item);
    const present = lines(next[k]);
    const at = present.findIndex((l) => subject(k, l) === about);
    if (at >= 0) {
      // A fuller or newer version replaces only what speech itself wrote.
      if (isOurs(present[at])) next[k] = present.map((l, i) => (i === at ? item : l)).join('\n');
    } else if (!seen.some((x) => subject(k, x) === about)) next[k] = addLines(next[k], [item]);
  }
  return { content: next, heard: known, changed };
}

const sameName = (a: string, b: string) => low(a) === low(b) || (soundKey(a).length > 1 && soundKey(a) === soundKey(b));
const sameRow = (a: Medication, b?: Medication) => !!b && MED_KEYS.every((k) => a[k] === b[k]);
const MED_KEYS = ['brand', 'generic', 'strength', 'form', 'dose', 'frequency', 'duration', 'instructions'] as const;

/**
 * Writes medicines the doctor named onto the sheet. A row is completed as more is said, but only while it is still
 * exactly what speech wrote. A row the doctor removed stays removed.
 */
export function fillMedicines(content: PrescriptionContent, heard: Heard, said: (HeardMedicine & { row: Medication })[]): { content: PrescriptionContent; heard: Heard; changed: boolean } {
  const known = [...(heard.medicines ?? [])];
  let rows = content.medications;
  let changed = false;
  for (const m of said) {
    if (!m.spoken.trim()) continue;
    const at = known.findIndex((k) => sameName(k.spoken, m.spoken));
    const old = known[at];
    if (!old) {
      if (known.length >= 20) break;
      known.push(m);
      if (!rows.some((r) => sameName(r.brand, m.row.brand))) rows = [...rows, m.row];
      changed = true;
      continue;
    }
    // Later talk that leaves a detail out does not erase it.
    const row = Object.fromEntries(MED_KEYS.map((k) => [k, m.row[k] || old.row?.[k] || ''])) as unknown as Medication;
    if (old.row && (old.row.brand !== row.brand)) row.brand = old.row.brand;
    if (!old.row || sameRow(row, old.row)) continue;
    rows = rows.map((r) => (sameRow(r, old.row) ? row : r));
    known[at] = { ...m, spoken: old.spoken, row };
    changed = true;
  }
  return { content: { ...content, medications: rows }, heard: { ...heard, medicines: known }, changed };
}
/** Marks what live words added, because the recording is heard again more carefully. */
export function markUnsure(before: Heard, after: Heard): Heard {
  const added = (k: RoutedKey) => (after[k] ?? []).filter((x) => !before[k]?.includes(x)).map((x): [RoutedKey, string] => [k, x]);
  const names = (after.medicines ?? []).filter((m) => !before.medicines?.some((b) => b.spoken === m.spoken)).map((m): ['medicines', string] => ['medicines', m.spoken]);
  return { ...after, unsure: [...(before.unsure ?? []), ...ROUTED.flatMap(added), ...names] };
}

/**
 * Takes back live entries that the recording does not confirm, but only while the doctor has left them as they were.
 * Until everything is "settled", confirmed ones are looked at again next time.
 */
export function correct(content: PrescriptionContent, heard: Heard, said: Said, settled: boolean): { content: PrescriptionContent; heard: Heard; changed: boolean } {
  const next = { ...content };
  const known: Heard = { ...heard };
  const unsure: NonNullable<Heard['unsure']> = [];
  let changed = false;
  for (const [k, item] of heard.unsure ?? []) {
    if (k === 'medicines') {
      if (said.medicines?.some((m) => sameName(m.spoken, item))) { unsure.push([k, item]); continue; }
      const old = known.medicines?.find((m) => m.spoken === item);
      const at = next.medications.findIndex((r) => sameRow(r, old?.row));
      if (at < 0) continue;
      next.medications = next.medications.filter((_, i) => i !== at);
      known.medicines = known.medicines!.filter((m) => m !== old);
    } else {
      if (said.items[k]?.some((x) => subject(k, x) === subject(k, item))) { unsure.push([k, item]); continue; }
      const kept = lines(next[k]).filter((l) => low(l) !== low(item));
      if (kept.length === lines(next[k]).length) continue;
      next[k] = kept.join('\n');
      known[k] = known[k]?.filter((x) => low(x) !== low(item));
    }
    changed = true;
  }
  return { content: next, heard: { ...known, unsure: settled ? [] : unsure }, changed };
}

const pieces = (s: string) => s.split(/\n|,\s|;\s|(?<=[.।])\s+/).map((x) => x.trim()).filter(Boolean);
/** The parts of a text that are in none of the others. */
export function newParts(text: string, ...others: string[]): string {
  const flat = (s: string) => low(s).replace(/[.।]+$/, '');
  const old = others.map(low).join('\n');
  return pieces(text).filter((p) => !old.includes(flat(p))).join('\n');
}

/** A medicine still exactly as heard, so the doctor has not checked it yet. */
export const isHeardMedicine = (heard: Heard | undefined, m: Medication) => !!heard?.medicines?.some((h) => sameRow(m, h.row));

/** Joins two sets of changes to the medicines. Null when both changed the same detail of the same one. */
function mergeRows(base: Medication[], mine: Medication[], theirs: Medication[]): Medication[] | null {
  const has = (list: Medication[], m: Medication) => list.some((x) => sameRow(x, m));
  let out = [...mine];
  const used = new Set<Medication>();
  for (const [i, b] of base.entries()) {
    if (has(theirs, b)) continue;
    // The same place holding a new version of the same medicine is an edit; otherwise it was removed.
    const t = theirs[i] && !has(base, theirs[i]) && (sameName(theirs[i].brand, b.brand) || theirs.length === base.length) ? theirs[i] : undefined;
    const at = has(mine, b) ? mine.findIndex((x) => sameRow(x, b)) : mine[i] && !has(base, mine[i]) && (sameName(mine[i].brand, b.brand) || mine.length === base.length) ? i : -1;
    if (t) used.add(t);
    if (at < 0) { if (t) return null; continue; }
    if (!t) { if (!has(mine, b)) return null; out = out.filter((x) => x !== mine[at]); continue; }
    const m = mine[at];
    if (MED_KEYS.some((k) => m[k] !== b[k] && t[k] !== b[k] && m[k] !== t[k])) return null;
    out[out.indexOf(m)] = Object.fromEntries(MED_KEYS.map((k) => [k, m[k] !== b[k] ? m[k] : t[k]])) as unknown as Medication;
  }
  for (const t of theirs) if (!has(base, t) && !used.has(t) && !has(out, t)) {
    if (out.some((x) => !has(base, x) && x.brand && sameName(x.brand, t.brand))) return null;
    out.push(t);
  }
  return out;
}

/** Lines still exactly as heard, for the doctor to check. */
export const isHeard = (heard: Heard | undefined, k: RoutedKey, line: string) => !!heard?.[k]?.some((x) => low(x) === low(line));

/**
 * Joins two sets of changes to the same draft. Lists keep both sides' additions and removals.
 * Returns null when both changed the same single value or the medicines, which only the doctor can settle.
 */
export function mergeContent(base: PrescriptionContent, mine: PrescriptionContent, theirs: PrescriptionContent): PrescriptionContent | null {
  const out = { ...mine };
  for (const k of ROUTED) {
    if (mine[k] === theirs[k] || theirs[k] === base[k]) continue;
    if (mine[k] === base[k]) { out[k] = theirs[k]; continue; }
    if (k === 'diagnosis' || k === 'followUp') return null;
    const [b, m, t] = [base[k], mine[k], theirs[k]].map(lines);
    out[k] = [...m.filter((l) => t.includes(l) || !b.includes(l)), ...t.filter((l) => !b.includes(l) && !m.includes(l))].join('\n');
  }
  const rows = mergeRows(base.medications, mine.medications, theirs.medications);
  if (!rows) return null;
  out.medications = rows;
  return out;
}

/* Who said what. Labels sit at the start of a line: "Doctor: ..." */
export type Speaker = 'Doctor' | 'Patient' | '';
export function speakerOf(line: string): { speaker: Speaker; text: string } {
  const m = line.match(/^\s*(Doctor|Patient)\s*:\s*/);
  return m ? { speaker: m[1] as Speaker, text: line.slice(m[0].length) } : { speaker: '', text: line };
}
export const withSpeaker = (speaker: Speaker, text: string) => (speaker ? `${speaker}: ${text}` : text);

/** Puts heard details in a patient form: only where nothing is written, or where an earlier hearing still stands. */
export type PatientAuto = Partial<Record<'name' | 'age' | 'gender' | 'phone' | 'weightKg', string | number>>;
export function fillPatient<T extends Record<keyof PatientAuto, unknown>>(form: T, auto: PatientAuto, heard?: HeardPatient): { form: T; auto: PatientAuto } | null {
  if (!heard) return null;
  const next = { ...form };
  const mark = { ...auto };
  let changed = false;
  for (const k of ['name', 'age', 'gender', 'phone', 'weightKg'] as const) {
    const v = heard[k];
    // Once the doctor has written or cleared it, it is theirs.
    if (!v || v === auto[k] || (auto[k] === undefined ? !!form[k] : form[k] !== auto[k])) continue;
    (next as Record<string, unknown>)[k] = mark[k] = v;
    changed = true;
  }
  return changed ? { form: next, auto: mark } : null;
}
