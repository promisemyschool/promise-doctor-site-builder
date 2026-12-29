import { findTests } from './lab-tests';
import { formOf, isMisreadForm, latinDigits, NEUTRAL, readStrength, words, type MedicineIndex } from './medicine-index';

/** From DocRev: sorts the text of a prescription photo into medicines, dosing and tests. */
export interface ReadMedicine { written: string; name: string; strength: string; form: string; frequency: string; duration: string; candidateIds: string[]; certain: boolean }
export interface Reading { medicines: ReadMedicine[]; tests: string[]; results: string[]; followUp: string; date: string; doctorName: string; complaints: string[]; vitals: string[] }
const SLOT = String.raw`(?:\d+\s*\/\s*\d+|\d{1,2}(?:\.\d+)?\s*[½¼¾]?|[½¼¾])`;
const DOSES = new RegExp(String.raw`(?<!\d)${SLOT}(?:\s*\+\s*${SLOT}){1,3}(?!\d)`);
const WRITTEN_DATE = /\b(?:date|dt)\b\s*[:.\-]*\s*(\d{1,2}\s?[/.-]\s?\d{1,2}\s?[/.-]\s?\d{2,4})(?!\d)/i;
/** A dose with one part unread: "?+0+1". It shows a medicine is above it but not how much to take. */
const UNREAD_DOSES = /\?\s*\+|\+\s*\?/;
const FREQUENCY_WORD = /\b(?:od|bd|bid|tds|tid|qid|qds|hs|sos|prn|stat|once daily|twice daily|thrice daily|(?:\d+|once|twice|three times)\s*(?:times\s*)?(?:a|per)\s*day)\b/i;
const DURATION = /(\d+)\s*(days?|weeks?|months?|দিন|সপ্তাহ|মাস)|চলবে|\bcontinue\b/i;
const FORM_LABEL: Record<string, string> = { tablet: "Tablet", capsule: "Capsule", liquid: "Syrup", injection: "Injection", drop: "Drops", suppository: "Suppository" };

/** Headings, vital signs and patient details are never medicines. */
const NOT_MEDICINE =
  /\b(?:patient|name|age|sex|gender|address|mobile|phone|reg(?:istration)?|bmdc|mbbs|fcps|hospital|clinic|diagnostic|chamber|signature|professor|consultant|specialist|medical officer|pulse|temp(?:erature)?|weight|diagnosis|follow\s*up|urine out\s*put|bp|lmp|edd|o\/e|c\/c|h\/o|date|time)\b/i;

/** "Come back after 7 days" is about the next visit, not how long to take a medicine. */
const NEXT_VISIT = /follow\s*-?\s*up|\b(?:review|revisit|come (?:back|again)|next visit|after\s+\d+\s*(?:days?|weeks?|months?))\b|আসবেন|সাক্ষাৎ|সাক্ষাত|দেখা করবেন|(?:দিন|সপ্তাহ|মাস)\s*পর/i;

export function readDosing(line: string): { frequency: string | null; duration: string | null } {
  const text = latinDigits(line);
  const found = text.match(DOSES);
  const before = text.slice(0, found?.index ?? 0);
  const after = text.slice((found?.index ?? 0) + (found?.[0].length ?? 0));
  // "0+0" out of "s+0+0" is not the dose, and neither is "0+0+0".
  const whole = found && !/\+\s*$/.test(before) && !/^\s*\+/.test(after) && /[1-9½¼¾]/.test(found[0]);
  const doses = whole ? found[0].replace(/\s+/g, "") : null;
  const duration = text.match(DURATION)?.[0].replace(/\s+/g, " ").trim();
  return { frequency: doses ?? text.match(FREQUENCY_WORD)?.[0] ?? null, duration: duration ?? null };
}

/**
 * Photos with two columns put a test or a complaint in front of a medicine: "Echo - 2D  8. Tab. Esita 5 mg".
 * Cut before each "Tab." that is followed by a name.
 */
const FORM_START = /(?:(?<![\w.])[\dB]{1,2}\s*[.)]\s*)?(?<![A-Za-z(])(?:tab|cap|syp|syr|inj|supp?)\s*[.:]\s*(?=([a-z]{3,}))/gi;

function splitColumns(line: string): string[] {
  const cuts = [...line.matchAll(FORM_START)].filter((m) => m.index > 0 && !NEUTRAL.test(m[1]!.toLowerCase())).map((m) => m.index);
  return [0, ...cuts].map((from, i) => line.slice(from, cuts[i]).trim()).filter(Boolean);
}

/** Garbled text often contains "od" or "3 days" by chance. A wrong dose is worse than a missing one. */
function isGarbled(line: string): boolean {
  return words(line).filter((w) => /^[a-z]+$/.test(w) && !NEUTRAL.test(w) && !formOf(w)).length >= 2;
}

/** The strength as written, so "(20)" stays "20" and is not given a unit nobody wrote. */
function strengthText(line: string): string | null {
  const full = latinDigits(line).match(/\d+(?:\.\d+)?\s*(?:mcg|mg|gm|g|ml|iu|%)(?![a-z])(?:\s*\/\s*\d+(?:\.\d+)?\s*ml)?/i)?.[0];
  return full?.replace(/\s+/g, " ") ?? readStrength(line)?.value ?? null;
}

/**
 * Sorts each line into medicine, dosing for the medicine above, lab test, or neither.
 * A line becomes a medicine when the catalog knows a name in it, or when it starts with a dosage form.
 */
export function parsePrescriptionText(raw: string, index: MedicineIndex): Reading {
  const medicines: ReadMedicine[] = [];
  const tests = new Map<string, { raw: string; isResult: boolean }>();
  let followUp = '';
  let doctorName = '';
  const vitals: string[] = [];

  const lines = raw.split(/\r?\n/).flatMap((source) => splitColumns(source.replace(/\s+/g, " ").trim()));
  for (const [i, line] of lines.entries()) {
    if (line.length < 2) continue;
    const next = NEXT_VISIT.test(latinDigits(line)) ? latinDigits(line).match(DURATION)?.[0] : null;
    if (next && !followUp) followUp = `After ${next.trim()}`;
    if (!doctorName && /^\s*(?:prof\.?\s*)?dr\b\.?\s*[a-z]/i.test(line) && line.length < 90) { doctorName = line.slice(0, 120); continue; }
    const bp = latinDigits(line).match(/\bb\.?p\b\.?\s*[:=-]?\s*(\d{2,3})\s*\/\s*(\d{2,3})/i);
    if (bp && !vitals.length) vitals.push(`BP: ${bp[1]}/${bp[2]} mmHg`);

    const tokens = words(line).filter((w) => !/^\d+$/.test(w));
    const form = tokens.slice(0, 3).map(formOf).find(Boolean) ?? null;
    const dosing = readDosing(line);
    const strength = strengthText(line);
    const hasUnit = Boolean(readStrength(line)?.unit);

    const found = findTests(line);
    if (found.length && !form) {
      for (const t of found) if (!tests.has(t.label)) tests.set(t.label, { raw: t.raw, isResult: t.isResult });
      continue;
    }

    const blocked = NOT_MEDICINE.test(line) && !form;
    const hit = blocked ? null : index.match(line);
    const top = hit?.matches[0];
    const exact = Boolean(top?.matchStage.startsWith("exact"));
    const misread = tokens.slice(0, 3).some((w, at) => isMisreadForm(w) && at + 1 < tokens.length);
    // Doctors write the dose under the name: "Trego" and then "1+0+1".
    const below = latinDigits(lines[i + 1] ?? "").slice(0, 24);
    const doseBelow = (DOSES.test(below) || UNREAD_DOSES.test(below)) && tokens.length <= 4;
    const evidence = Boolean(form || misread || hasUnit || dosing.frequency || doseBelow);
    const named = Boolean(top && hit?.matchedText && (evidence || (exact && hit.matchedText.length >= 6 && tokens.length <= 4)));
    // Nothing in the catalog, but the doctor wrote "Tab. something": keep it for the user to fix.
    const rest = tokens.filter((w) => !formOf(w) && /[a-z\u0980-\u09ff]{3,}/.test(w));
    const written = tokens.filter((w) => !/^\d/.test(w));
    const unread =
      !named &&
      !blocked &&
      ((Boolean(form) && /^(?:[a-z\u0980-\u09ff]{4,})/.test(rest[0] ?? "")) || (isMisreadForm(written[0] ?? "") && /^[a-z]{5,}$/.test(written[1] ?? "")));

    if (named || unread) {
      const generic = top?.matchStage.startsWith("generic");
      medicines.push({
        written: line.slice(0, 500),
        // Keep the words as read. A near match is offered to choose from, never written in as if it had been read.
        name: named ? (generic ? top!.medicine.genericNameEn ?? '' : exact ? top!.medicine.brandNameEn : titleCase(hit!.matchedText!)) : titleCase(form ? rest[0]! : written[1]!),
        strength: strength ?? '',
        form: form ? (FORM_LABEL[form] ?? '') : '',
        frequency: dosing.frequency ?? '',
        duration: dosing.duration ?? '',
        candidateIds: named ? hit!.matches.map((m) => m.medicine.id) : [],
        certain: Boolean(hit?.certain),
      });
      continue;
    }

    const last = medicines[medicines.length - 1];
    // "Fever 3 days" from the column beside it says how long the patient was ill, not how long to take the medicine.
    if (!DOSES.test(latinDigits(line)) && /\b(?:fever|pain|ache|cough|since|h\/o|c\/c)\b|জ্বর|ব্যথা|কাশি/i.test(line)) continue;
    if (last && !blocked && !NEXT_VISIT.test(latinDigits(line)) && (dosing.frequency || dosing.duration) && (DOSES.test(latinDigits(line)) || !isGarbled(line))) {
      last.frequency ||= dosing.frequency ?? '';
      last.duration ||= dosing.duration ?? '';
    }
  }

  const date = latinDigits(raw).match(WRITTEN_DATE)?.[1] ?? '';
  const found = [...tests].map(([label, t]) => ({ label, ...t }));
  return { medicines: medicines.slice(0, 40), tests: found.filter((t) => !t.isResult).map((t) => t.label), results: found.filter((t) => t.isResult).map((t) => t.raw), followUp, date, doctorName, complaints: [], vitals };
}

function titleCase(text: string) {
  return text.replace(/(^|\s)([a-z])/g, (_, gap: string, c: string) => gap + c.toUpperCase());
}
