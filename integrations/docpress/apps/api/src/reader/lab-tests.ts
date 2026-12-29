import { latinDigits } from "./medicine-index";

/** From DocRev. Finds lab tests and scans written on a prescription. Pure code: no database. */
export type FoundTest = {
  key: string;
  label: string;
  /** Slug in our LabTest table, when we list the test. */
  slug: string | null;
  /** The text it was read from. */
  raw: string;
  /** A value is written beside it, so it looks like a past result and not a request. */
  isResult: boolean;
};

const T = (key: string, label: string, slug: string | null, re: RegExp) => ({ key, label, slug, re });

/** Order matters: a longer name comes before a shorter one that it contains. */
const TESTS = [
  T("cbc", "CBC", "cbc", /\bc\.?b\.?c\b\.?|complete blood count/),
  T("esr", "ESR", "erythrocyte-sedimentation-rateesr", /\besr\b/),
  T("crp", "C-Reactive Protein (CRP)", "c-reactive-protein-crp", /\bcrp\b|c[\s-]*reactive protein/),
  T("hba1c", "HbA1c", "hemoglobin-a1c-hba1c", /\bhb\s*a\s*[1il]\s*c\b/),
  T("rbs", "Random Blood Sugar (RBS)", "random-blood-sugar-rbs", /\brbs\b|random blood (?:sugar|glucose)/),
  T("fbs", "Fasting Blood Sugar (FBS)", "fasting-blood-sugar-fbs-fasting-plasma-glucose-fpg", /\bfbs\b|\bfpg\b|fasting (?:blood|plasma) (?:sugar|glucose)/),
  T("ogtt", "OGTT", "ogtt", /\bogtt\b/),
  T("creatinine", "Serum Creatinine", "serum-creatinine-blood-test", /(?:\bs(?:erum)?\b\.?\s*)?creat[il]n[il]ne\b/),
  T("uric-acid", "Serum Uric Acid", "serum-uric-acid", /(?:\bs(?:erum)?\b\.?\s*)?uric\s*acid\b/),
  T("electrolytes", "Serum Electrolytes", "serum-electrolyte", /(?:\bs(?:erum)?\b\.?\s*)?electrolytes?\b/),
  T("bilirubin", "Serum Bilirubin", "sbilirubin-total", /(?:\bs(?:erum)?\b\.?\s*)?bilirubin\b/),
  T("calcium", "Serum Calcium", "scalcium-ca", /\bs(?:erum)?\b\.?\s*calcium\b/),
  T("ferritin", "Serum Ferritin", "serum-ferritin", /(?:\bs(?:erum)?\b\.?\s*)?ferritin\b/),
  T("prolactin", "Prolactin", "prolactin", /(?:\bs(?:erum)?\b\.?\s*)?prolactin\b/),
  T("lipid", "Lipid Profile", "lipid-profile", /lipid\s*profile|\bflp\b/),
  T("lft", "Liver Function Test (LFT)", "liver-function-test-lft", /\blft\b|liver function/),
  T("sgpt", "SGPT / ALT", "sgpt-alt", /\bs\.?g\.?p\.?t\b/),
  T("sgot", "SGOT / AST", "sgotast", /\bs\.?g\.?o\.?t\b/),
  T("tsh", "TSH", "tsh-thyroid-stimulating-hormone", /\btsh\b/),
  T("ft4", "Free T4", "free-t4-f-t4", /\bf\.?\s*t4\b|free t4/),
  T("ft3", "Free T3", "free-triiodothyronine-free-t3", /\bf\.?\s*t3\b|free t3/),
  T("urine-cs", "Urine C/S", "urine-cs", /urine\s*(?:for\s*)?c\s*\/\s*s\b/),
  T("urine-re", "Urine R/E", "urine-re-routine-examination", /urine\s*(?:for\s*)?(?:r\s*[/.]?\s*(?:m\s*[/.]?\s*)?e\b)|urine routine/),
  T("ns1", "Dengue NS1", "dengue-ns1-antigen", /\bns\s*-?\s*1\b/),
  T("widal", "Widal Test", "widal-test", /\bwidal\b/),
  T("hbsag", "HBsAg", null, /\bhbs\s*ag\b/),
  T("aso", "ASO Titre", "aso-titre", /\baso\s*tit(?:re|er)\b/),
  T("ra", "Rheumatoid Factor (RF)", "rheumatoid-factor-rf", /\br\.?a\.?\s*(?:test|factor)\b|rheumatoid factor/),
  T("anti-ccp", "Anti-CCP", "anti-ccp", /anti[\s-]*ccp\b/),
  T("troponin", "Troponin-I", "troponin-i", /troponin/),
  T("pt-inr", "Prothrombin Time / INR", "prothrombin-time-pt-inr", /prothrombin|\binr\b/),
  T("d-dimer", "D-Dimer", "d-dimer", /d[\s-]dimer/),
  T("vit-d", "Vitamin D", "vitamin-d-total", /(?:25[\s(]*oh[\s)]*|\bs(?:erum)?\b\.?\s*)vit(?:amin)?\.?\s*d\b/),
  T("blood-group", "Blood Grouping", "blood-grouping-and-rh-factor", /blood\s*group/),
  T("ecg", "ECG", "ecg", /\becg\b/),
  T("echo", "Echocardiography", "echocardiography", /\becho(?:cardiogra\w*)?\b/),
  T("ett", "ETT", "ett", /\bett\b/),
  T("cxr", "Chest X-ray", "x-ray-chest-pa-view", /\bcxr\b|x\s*-?\s*ray\s*(?:of\s*)?chest|chest\s*x\s*-?\s*ray/),
  T("xray", "X-ray", null, /\bx\s*-?\s*ray\b/),
  T("usg-wa", "Ultrasound of whole abdomen", "ultrasound-usg-whole-abdomen", /\b(?:usg|uss|ultras\w*)\s*(?:of\s*)?(?:w\s*\/?\s*a\b|whole\s*abdomen)/),
  T("usg", "Ultrasound (USG)", null, /\busg\b|\buss\b|\bultraso(?:und|no\w*)\b/),
  T("mri", "MRI", null, /\bmri\b/),
  T("ct", "CT scan", null, /\bct\s*-?\s*scan\b|\bhrct\b/),
  T("endoscopy", "Endoscopy", null, /\bendoscop\w*/),
  T("colonoscopy", "Colonoscopy", null, /\bcolonoscop\w*/),
  T("fnac", "FNAC", null, /\bfnac\b/),
  T("pta", "Pure tone audiometry (PTA)", null, /\baudiomet\w*|\bpta\b(?=.*(?:imped|tympan))/),
  T("opg", "OPG", "opg", /\bopg\b/),
] as const;

const BODY_PART = /^\s*(?:(?:of|the|both|left|right|lt|rt|b\/l)\s+)*((?:l\/?s|c|d|lumbo\s*sacral|cervical|lumbar)?\s*(?:spine|knee|chest|skull|pns|pelvis|hand|foot|ankle|shoulder|hip|brain|abdomen|kub|wrist|elbow|neck|nasopharynx)(?:\s*joint)?)/i;

/** "RBS 8.0", "S. creatinine - 1.2 mg/dl", "HbA1c: 7%". Not "X-ray 2 views" or a list number. */
const VALUE_AFTER = /^\s*(?:[:=\-–]|is)?\s*(\d+(?:\.\d+)?)(?!\s*(?:view|times|days?|weeks?|months?|[.)]\s))/i;
/** Panels and yes/no tests have no single number, so a digit after them is a list number or a misread. */
const NO_SINGLE_VALUE = new Set(["cbc", "lipid", "lft", "electrolytes", "urine-cs", "urine-re", "widal", "hbsag", "blood-group", "ns1"]);
const SCANS = new Set(["ecg", "echo", "ett", "cxr", "xray", "usg-wa", "usg", "mri", "ct", "endoscopy", "colonoscopy", "fnac", "pta", "opg"]);

export function findTests(line: string): FoundTest[] {
  const text = latinDigits(line).toLowerCase();
  const taken: Array<[number, number]> = [];
  const found: Array<FoundTest & { at: number }> = [];
  for (const test of TESTS) {
    const m = test.re.exec(text);
    if (!m) continue;
    const from = m.index;
    let to = from + m[0].length;
    if (taken.some(([a, b]) => from < b && to > a)) continue;
    const rest = text.slice(to);
    let label: string = test.label;
    const isScan = SCANS.has(test.key);
    const part = isScan && !["cxr", "usg-wa"].includes(test.key) ? rest.match(BODY_PART) : null;
    if (part) {
      to += part[0].length;
      const name = part[1]!.replace(/\s+/g, " ").trim().replace(/\bl\/?s\b/i, "LS").replace(/\bpns\b/i, "PNS").replace(/\bkub\b/i, "KUB");
      label = `${test.label} (${name})`;
    }
    const value = isScan || NO_SINGLE_VALUE.has(test.key) ? null : rest.match(VALUE_AFTER);
    taken.push([from, to]);
    found.push({
      key: test.key,
      label,
      slug: test.slug,
      raw: line.slice(from, Math.min(line.length, to + (value ? value[0].length : 0))).trim(),
      isResult: Boolean(value),
      at: from,
    });
  }
  return found.sort((a, b) => a.at - b.at).map(({ key, label, slug, raw, isResult }) => ({ key, label, slug, raw, isResult }));
}
