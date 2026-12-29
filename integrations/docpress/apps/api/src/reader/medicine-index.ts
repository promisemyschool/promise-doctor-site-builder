/**
 * From DocRev. Finds catalog medicines inside one line of prescription text. Pure code: no database.
 * It favours never confirming the wrong medicine over finding something.
 */
export type CatalogMedicine = {
  id: string;
  brandNameEn: string;
  brandNameBn: string | null;
  strength: string | null;
  dosageForm: string | null;
  genericNameEn: string | null;
};

export type LineMatch = {
  medicine: CatalogMedicine;
  matchConfidence: number;
  matchStage: string;
};

export type LineMatchResult = {
  matches: LineMatch[];
  /** The words in the line that were read as the medicine name. */
  matchedText: string | null;
  /** Exact full brand, matching strength, one possible product: safe to confirm without asking. Always matches[0]. */
  certain: boolean;
};

const BN_ZERO = 0x09e6;
export const latinDigits = (text: string) =>
  text.normalize("NFC").replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - BN_ZERO));

const FORM_WORDS: Array<[RegExp, string]> = [
  [/^(?:tab|tabs|tablet|tablets|tb|ট্যাবলেট|ট্যাব)$/, "tablet"],
  [/^(?:cap|caps|capsule|capsules|ক্যাপসুল|ক্যাপ)$/, "capsule"],
  [/^(?:syr|syp|syrup|susp|suspension|সিরাপ)$/, "liquid"],
  [/^(?:inj|injection|ইনজেকশন|inf|infusion)$/, "injection"],
  [/^(?:drop|drops|ড্রপ)$/, "drop"],
  [/^(?:cream|crm|oint|ointment|gel|lotion|shampoo|soap)$/, "topical"],
  [/^(?:supp|suppo|suppository)$/, "suppository"],
  [/^(?:spray|inhaler|neb|nebuliser|nebulizer)$/, "inhaled"],
  [/^(?:sachet|mouthwash|powder)$/, "other"],
];

export function formOf(word: string): string | null {
  const w = word.toLowerCase().replace(/[.:]+$/, "");
  return FORM_WORDS.find(([re]) => re.test(w))?.[1] ?? null;
}

/**
 * How a photo reader spells a handwritten "Tab.", "Cap.", "Syp." or "Inj.". It shows that a medicine follows,
 * but not which form it is, so it is never used to confirm a product.
 */
const MISREAD_FORM = /^(?:[tfyrj][aeou][bsl6h]s?|ta[bsl]?|t[bs]|[ce]a[ypq]|c[ao]p|s[ypvi]?p|[ijl1][nm][iyjg]{1,2}|[fl]n[jy]|s[uo]p+|tcs|cp|cyp)$/;

export function isMisreadForm(word: string): boolean {
  return MISREAD_FORM.test(word.toLowerCase());
}

/** Whether a catalog dosage form agrees with the form written on the prescription. */
function formAgrees(written: string, catalog: string | null): boolean {
  const c = (catalog || "").toLowerCase();
  switch (written) {
    case "tablet":
      return c.includes("tablet");
    case "capsule":
      // MUPS and enteric coated products are written as either "Cap." or "Tab.".
      return c.includes("capsule") || c.includes("mups");
    case "liquid":
      return /syrup|suspension|solution/.test(c) && !/ophthalmic|topical|nasal/.test(c);
    case "injection":
      return /injection|infusion/.test(c);
    case "drop":
      return /drop|ophthalmic|nasal/.test(c);
    case "topical":
      return /cream|ointment|gel|lotion|shampoo|topical|soap/.test(c);
    case "suppository":
      return c.includes("suppositor");
    case "inhaled":
      return /spray|inhal|nebul/.test(c);
    default:
      return false;
  }
}

/** Words that can sit next to a medicine name without being part of it. */
export const NEUTRAL =
  /^(?:mg|mcg|gm|g|ml|iu|od|bd|bid|tds|tid|qid|qds|hs|sos|stat|prn|daily|once|twice|thrice|day|days|week|weeks|month|months|for|x|after|before|meal|meals|food|at|night|morning|noon|the|and|take|if|pain|fever|then|continue|per|dose|eye|ear|nasal|oral|দিন|মাস|সপ্তাহ|চলবে|খাবার|পরে|পর|আগে|সকালে|রাতে|দুপুরে|বার|করে|টি|ব্যথা|হলে|জ্বর)$/;

export function words(text: string): string[] {
  return latinDigits(text)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/(?<=[a-z])['’](?=[a-z])/g, "")
    .replace(/[^a-z0-9.%\u0980-\u09ff]+/g, " ")
    .replace(/(?<![\d.])(\d{1,2})\.(?=[a-z]{2})/g, "$1 ")
    // "Fenadin60" and "Tab.Algin" are two words written close together.
    .replace(/(?<![a-z0-9])([a-z]{4,})(\d{2,4})(?![a-z0-9])/g, "$1 $2")
    .replace(/(?<![a-z])([a-z]{2,4})\.(?=[a-z]{3})/g, "$1 ")
    .split(" ")
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter(Boolean);
}

const nameKey = (text: string) => words(text).join(" ").replace(/\./g, "");

/** Letters and digits that readers commonly swap collapse to the same shape. */
export function shapeKey(text: string): string {
  return nameKey(text)
    .replace(/0/g, "o")
    .replace(/[1|i]/g, "l")
    .replace(/5/g, "s")
    .replace(/8/g, "b")
    .replace(/rn/g, "m")
    .replace(/vv/g, "w");
}

export function editSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (!a || !b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return 1 - prev[b.length]! / Math.max(a.length, b.length);
}

function bigrams(text: string): Set<string> {
  const padded = ` ${text} `;
  const out = new Set<string>();
  for (let i = 0; i < padded.length - 1; i++) out.add(padded.slice(i, i + 2));
  return out;
}

class NameIndex {
  readonly names: string[];
  private readonly byName: Map<string, CatalogMedicine[]>;
  private readonly byShape = new Map<string, string[]>();
  private readonly byBigram = new Map<string, number[]>();

  constructor(byName: Map<string, CatalogMedicine[]>) {
    this.byName = byName;
    this.names = [...byName.keys()];
    this.names.forEach((name, i) => {
      const shape = shapeKey(name);
      this.byShape.set(shape, [...(this.byShape.get(shape) ?? []), name]);
      for (const g of bigrams(name)) {
        const list = this.byBigram.get(g);
        if (list) list.push(i);
        else this.byBigram.set(g, [i]);
      }
    });
  }

  get(name: string) {
    return this.byName.get(name) ?? [];
  }

  /** Closest names, best first. 1 is exact, 0.95 differs only by commonly swapped characters. */
  near(query: string, limit = 5): Array<{ name: string; score: number }> {
    const found = new Map<string, number>();
    if (this.byName.has(query)) found.set(query, 1);
    for (const name of this.byShape.get(shapeKey(query)) ?? []) if (!found.has(name)) found.set(name, 0.95);
    const shared = new Map<number, number>();
    for (const g of bigrams(query)) for (const i of this.byBigram.get(g) ?? []) shared.set(i, (shared.get(i) ?? 0) + 1);
    const close = [...shared]
      .filter(([i, n]) => Math.abs(this.names[i]!.length - query.length) <= 2 && n >= Math.max(2, query.length * 0.35))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 80);
    for (const [i] of close) {
      const name = this.names[i]!;
      const score = Math.min(0.94, editSimilarity(query, name));
      if (score > (found.get(name) ?? 0)) found.set(name, score);
    }
    return [...found].map(([name, score]) => ({ name, score })).sort((a, b) => b.score - a.score).slice(0, limit);
  }
}

export type WrittenStrength = { value: string; unit: string | null };

/**
 * "500 mg", "15 mg/5 ml", "(20)" and the "20" of "Tab. Seclo 20" are all strengths.
 * "1+0+1" and "x 7 days" are not.
 */
export function readStrength(text: string): WrittenStrength | null {
  const s = latinDigits(text).toLowerCase().replace(/\s+/g, " ");
  const withUnit = s.match(/(\d+(?:\.\d+)?)\s*(mcg|µg|mg|gm|g|ml|iu|%)(?![a-z])/);
  if (withUnit) return { value: String(Number(withUnit[1])), unit: withUnit[2]!.replace("gm", "g").replace("µg", "mcg") };
  const bracketed = s.match(/\(\s*(\d+(?:\.\d+)?)\s*\)/);
  if (bracketed) return { value: String(Number(bracketed[1])), unit: null };
  const doses = s.replace(/[\d½¼¾./]+(?:\s*\+\s*[\d½¼¾./]+)+/g, " ").replace(/(?:x\s*)?\d+\s*(?:day|week|month|দিন|সপ্তাহ|মাস|বার)\S*/g, " ");
  const bare = doses.match(/[a-z\u0980-\u09ff]\s*[-–]?\s*(\d+(?:\.\d+)?)(?![\d.]*\s*[a-z\u0980-\u09ff+/])/);
  return bare ? { value: String(Number(bare[1])), unit: null } : null;
}

function strengthAgrees(written: WrittenStrength, catalog: string | null): boolean {
  const s = (catalog || "").toLowerCase().replace(/\s+/g, "");
  const m = s.match(/^(\d+(?:\.\d+)?)(mcg|mg|gm|g|ml|iu|%)?/);
  if (!m) return false;
  const unit = m[2]?.replace("gm", "g") ?? null;
  const value = Number(m[1]);
  // A single number does not describe a combination such as "500 mg+65 mg".
  if (s.includes("+")) return false;
  if (!written.unit) return value === Number(written.value);
  const mg = (n: number, u: string | null) => (u === "g" ? n * 1000 : u === "mcg" ? n / 1000 : u === "mg" ? n : null);
  const a = mg(Number(written.value), written.unit);
  const b = mg(value, unit);
  return a != null && b != null ? Math.abs(a - b) < 1e-9 : unit === written.unit && value === Number(written.value);
}

/** Doctors write one part of a combination, or the total: "500" for "2.5 mg+500 mg", "625" for "500 mg+125 mg". */
function namesPartOf(written: WrittenStrength, catalog: string | null): boolean {
  const parts = (catalog || "").split("+").map((part) => part.trim());
  if (parts.length < 2) return false;
  const total = parts.every((p) => /^\d+(?:\.\d+)?\s*mg$/i.test(p)) ? `${parts.reduce((sum, p) => sum + parseFloat(p), 0)} mg` : null;
  return parts.some((p) => strengthAgrees(written, p)) || (total !== null && strengthAgrees(written, total));
}

/** Short ways of writing a generic. Only used straight after a dosage form: "P/C" alone can mean "after meals". */
const SHORT_GENERICS: Array<[RegExp, string]> = [[/^(?:p\s*[/.]?\s*c|pcm|para)$/i, "paracetamol"]];

export class MedicineIndex {
  private readonly brands: NameIndex;
  private readonly generics: NameIndex;
  private readonly byId = new Map<string, CatalogMedicine>();

  constructor(medicines: CatalogMedicine[]) {
    const brands = new Map<string, CatalogMedicine[]>();
    const generics = new Map<string, CatalogMedicine[]>();
    const add = (map: Map<string, CatalogMedicine[]>, name: string | null, m: CatalogMedicine) => {
      const key = nameKey(name || "");
      if (key.length < 2) return;
      const list = map.get(key);
      if (list) list.push(m);
      else map.set(key, [m]);
    };
    for (const m of medicines) {
      this.byId.set(m.id, m);
      add(brands, m.brandNameEn, m);
      add(brands, m.brandNameBn, m);
      if (m.genericNameEn && !m.genericNameEn.includes("+")) add(generics, m.genericNameEn, m);
    }
    this.brands = new NameIndex(brands);
    this.generics = new NameIndex(generics);
  }

  get(id: string) {
    return this.byId.get(id) ?? null;
  }

  match(line: string, hints: { strength?: string | null; dosageForm?: string | null } = {}, limit = 6): LineMatchResult {
    const none: LineMatchResult = { matches: [], matchedText: null, certain: false };
    const all = words(line);
    const formAt = all.findIndex((w) => formOf(w));
    const form = formOf(all[formAt] ?? "") ?? (hints.dosageForm ? words(hints.dosageForm).map(formOf).find(Boolean) ?? null : null);
    const strength = (hints.strength ? readStrength(`x ${hints.strength}`) : null) ?? readStrength(line);

    const afterForm = latinDigits(line).match(/\b(?:tab|cap|syp|syr|supp?)[a-z]*\s*[.:\-]?\s*([a-z]\s*[/.]\s*[a-z]|[a-z]{3,4})(?![a-z])/i)?.[1];
    const short = SHORT_GENERICS.find(([re]) => afterForm && re.test(afterForm.trim()));

    // Try each run of one to three words, starting near the front of the line.
    const names = all.filter((w, i) => !formOf(w) && !(i < 3 && all.length > i + 1 && isMisreadForm(w)));
    let best: { name: string; score: number; rank: number; from: number; to: number } | null = null;
    const alternatives = new Map<string, number>();
    for (let from = 0; from < Math.min(names.length, 7); from++) {
      for (let size = 1; size <= 3 && from + size <= names.length; size++) {
        const query = names.slice(from, from + size).join(" ").replace(/\./g, "");
        const letters = query.replace(/[^a-z\u0980-\u09ff]/g, "").length;
        if (letters < 3 || NEUTRAL.test(query)) continue;
        for (const { name, score } of this.brands.near(query)) {
          // Short names need every letter right: one wrong letter usually makes another brand.
          if (score < (query.length < 5 ? 0.95 : query.length < 7 ? 0.8 : 0.75)) continue;
          alternatives.set(name, Math.max(alternatives.get(name) ?? 0, score));
          const rank = score + Math.min(name.length, 14) * 0.004 - from * 0.01;
          if (!best || rank > best.rank) best = { name, score, rank, from, to: from + size };
        }
      }
    }

    if (short && !(best && best.score === 1 && best.name.length > 3)) {
      const rows = this.generics.get(short[1]);
      return { matches: this.order(rows, form, strength, 0.7, "generic", limit), matchedText: short[1], certain: false };
    }

    if (!best || best.score < 0.9) {
      // Doctors also write the generic itself: "Inj. Ceftriaxone 1 gm".
      for (let from = 0; from < Math.min(names.length, 5); from++) {
        for (let size = 2; size >= 1; size--) {
          const query = names.slice(from, from + size).join(" ").replace(/\./g, "");
          if (query.length < 6) continue;
          const hit = this.generics.near(query, 1)[0];
          if (!hit || hit.score < 0.85 || (best && hit.score <= best.score)) continue;
          const rows = this.generics.get(hit.name);
          return { matches: this.order(rows, form, strength, 0.7 * hit.score, "generic", limit), matchedText: hit.name, certain: false };
        }
      }
    }
    if (!best) return none;

    const lead = best;
    const out: LineMatch[] = [];
    const seen = new Set<string>();
    const ranked = [...alternatives].sort((a, b) => (b[0] === lead.name ? 1 : 0) - (a[0] === lead.name ? 1 : 0) || b[1] - a[1]);
    for (const [name, score] of ranked.slice(0, 4)) {
      const base = score === 1 ? 0.86 : score * 0.82;
      const stage = score === 1 ? "exact_brand" : score >= 0.95 ? "lookalike_letters" : "similar_brand";
      for (const row of this.order(this.brands.get(name), form, strength, base, stage, name === lead.name ? 5 : 2)) {
        if (!seen.has(row.medicine.id)) out.push(row);
        seen.add(row.medicine.id);
      }
    }
    // The best-read name stays first; its own strengths are already in order.
    const sure = this.certainProduct(line, names, lead, form, strength);
    const first = sure && out.find((m) => m.medicine.id === sure.id);
    const matches = (first ? [first, ...out.filter((m) => m !== first)] : out).slice(0, limit);
    return { matches, matchedText: names.slice(lead.from, lead.to).join(" "), certain: Boolean(first) };
  }

  private order(rows: CatalogMedicine[], form: string | null, strength: WrittenStrength | null, base: number, stage: string, limit: number): LineMatch[] {
    return rows
      .map((medicine) => {
        const sameStrength = strength ? strengthAgrees(strength, medicine.strength) : null;
        const partStrength = strength && !sameStrength ? namesPartOf(strength, medicine.strength) : false;
        const sameForm = form ? formAgrees(form, medicine.dosageForm) : null;
        const confidence = base + (sameStrength ? 0.09 : partStrength ? 0.04 : sameStrength === false ? -0.12 : 0) + (sameForm ? 0.04 : sameForm === false ? -0.06 : 0);
        return {
          medicine,
          matchConfidence: Math.round(Math.max(0.05, Math.min(0.99, confidence)) * 100) / 100,
          matchStage: `${stage}${sameStrength ? "+strength" : partStrength ? "+strength_part" : sameStrength === false ? "+strength_mismatch" : ""}${sameForm ? "+form" : ""}`,
        };
      })
      .sort((a, b) => b.matchConfidence - a.matchConfidence)
      .slice(0, limit);
  }

  private certainProduct(
    line: string,
    names: string[],
    lead: { name: string; score: number; from: number; to: number },
    form: string | null,
    strength: WrittenStrength | null,
  ): CatalogMedicine | null {
    if (lead.score !== 1 || !strength || lead.name.replace(/[^a-z\u0980-\u09ff]/g, "").length < 3) return null;
    // "Voltaline/Clofenac/Diclofenac" is a choice left to someone else.
    if (/[a-z)]\s*\/\s*[a-z]{3,}/i.test(line)) return null;
    // "(20/40 mg)" names two strengths.
    if (/\d\s*\/\s*\d+\s*(?:mg|mcg|g)\b/i.test(latinDigits(line))) return null;
    // An unexplained word beside the name may be the rest of it: "Napa Ext", "Nexum Hops".
    const beside = [names[lead.from - 1], names[lead.to]];
    if (beside.some((w) => w && /[a-z\u0980-\u09ff]/.test(w) && !/^\d/.test(w) && !NEUTRAL.test(w))) return null;
    const possible = this.brands
      .get(lead.name)
      .filter((m) => strengthAgrees(strength, m.strength) && (!form || formAgrees(form, m.dosageForm)));
    if (possible.length !== 1) return null;
    // One wrong letter away from a different drug sold in the same strength: ask.
    const confusable = this.brands.near(lead.name, 12).some(
      ({ name, score }) =>
        name !== lead.name &&
        Math.round((1 - score) * Math.max(name.length, lead.name.length)) <= 1 &&
        name.length === lead.name.length &&
        this.brands.get(name).some((m) => m.genericNameEn !== possible[0]!.genericNameEn && strengthAgrees(strength, m.strength) && (!form || formAgrees(form, m.dosageForm))),
    );
    return confusable ? null : possible[0]!;
  }
}
