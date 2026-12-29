import { addLines, lines } from './catalog';
import type { Heard } from './route';
export const SUMMARY_FIELDS = [
  ['chiefComplaint', 'Chief complaint'],
  ['presentIllness', 'History of present illness'],
  ['pastHistory', 'Past medical and surgical history'],
  ['medicationHistory', 'Current medications'],
  ['allergies', 'Allergies'],
  ['familyHistory', 'Family and lifestyle history'],
  ['vitals', 'Vital signs'],
  ['examination', 'Examination findings'],
  ['assessment', 'Assessment (as stated by doctor)'],
  ['plan', 'Investigations, treatment and follow-up'],
] as const;
export type SummaryKey = (typeof SUMMARY_FIELDS)[number][0];

export interface SummaryField {
  value: string;
  source: 'ai' | 'doctor';
  uncertain: boolean;
  rev: number;
  /** What was said since the doctor edited this field. Shown below the doctor's text, never mixed into it. */
  suggestion?: string;
  /** What the doctor has already seen or removed, so it is not offered again. */
  known?: string;
}
export type Summary = Partial<Record<SummaryKey, SummaryField>>;

export interface Doctor {
  id: string; engine: Engine; email: string | null; mobile: string | null; emailVerified: boolean; hasPassword: boolean; hasGoogle: boolean; name: string; qualifications: string; specialty: string;
  bmdc: string; phone: string;
}
/** The doctor as printed: with the chamber where the patient was seen. */
export type PrintedDoctor = Doctor & { chamberName: string; chamberAddress: string };
export interface Patient {
  id: string; name: string; phone: string; email: string; age: number | null; gender: string;
  weightKg: number | null; allergies: string; conditions: string; medications: string;
}
export type PatientInput = Omit<Patient, 'id'>;

export interface Medication {
  brand: string; generic: string; strength: string; form: string;
  dose: string; frequency: string; duration: string; instructions: string;
}
export interface PrescriptionContent {
  chiefComplaints: string; examination: string; diagnosis: string; investigations: string;
  medications: Medication[]; advice: string; followUp: string;
}
export interface Prescription {
  id: string; sessionId: string; status: 'DRAFT' | 'FINALIZED'; version: number; revision: number;
  content: PrescriptionContent; heard?: Heard; finalizedAt: string | null; verifyCode: string;
  snapshot: { doctor: PrintedDoctor; patient: Patient } | null;
}
export interface Medicine {
  id: string; brand: string; generic: string; strength: string; form: string; manufacturer: string; isSample: boolean;
}
export interface VoiceProposal { engine?: Engine;
  heard: string;
  chiefComplaints: string; examination: string; diagnosis: string; investigations: string; advice: string; followUp: string;
  /** sure: false means the name was read with doubt, so the doctor always chooses. */
  medications: (Medication & { spoken: string; candidates: Medicine[]; sure?: boolean })[];
}
/** What was read from a photo of an earlier prescription. Nothing is saved until the doctor accepts it. */
export interface ReadProposal extends VoiceProposal { readBy: 'device' | 'cloud'; doctorName: string; date: string }
/** Whether this doctor's voice is known, for telling the doctor from the patient. */
export interface VoiceStatus { installed: boolean; samples: number; updatedAt: string | null; /** How closely the new sample matched the earlier ones, 0 to 1. */ match?: number | null }
export interface TranscriptChunk { id: string; seq: number; status: 'PENDING' | 'DONE' | 'FAILED'; text: string; error: string; }
export type RecordingState = 'IDLE' | 'RECORDING' | 'PAUSED';
export interface SessionListItem { id: string; status: 'OPEN' | 'CLOSED' | 'CANCELLED'; createdAt: string; patient: Patient | null; }
export interface Session extends SessionListItem {
  chamber: { id: string; name: string; address: string; phone: string } | null;
  recordingState: RecordingState;
  recordingDeviceId: string | null;
  consentAt: string | null;
  summary: Summary;
  summaryApprovedAt: string | null;
  aiError: string;
  chunks: TranscriptChunk[];
  prescriptions: Prescription[];
}
export const emptyContent = (): PrescriptionContent => ({
  chiefComplaints: '', examination: '', diagnosis: '', investigations: '', medications: [], advice: '', followUp: '',
});
export const emptyMedication = (): Medication => ({
  brand: '', generic: '', strength: '', form: '', dose: '', frequency: '', duration: '', instructions: '',
});
/** Seconds of audio per uploaded chunk. */
export const CHUNK_SECONDS = 20;

export const PRESCRIPTION_TEXT = [
  ['chiefComplaints', 'Chief complaints'], ['examination', 'Examination (O/E)'], ['diagnosis', 'Diagnosis'],
  ['investigations', 'Investigations'], ['advice', 'Advice'], ['followUp', 'Follow-up'],
] as const;

const normalizeStrength = (s: string) => s.toLowerCase().replace(/milligrams?/g, 'mg').replace(/millilit(er|re)s?/g, 'ml').replace(/micrograms?/g, 'mcg').replace(/\s+/g, '');

/** True when the doctor said a strength that the catalogue product does not have. */
export function strengthDiffers(spoken: string, product: string): boolean {
  const a = normalizeStrength(spoken);
  const b = normalizeStrength(product);
  if (!a || !b) return false;
  // A bare number ("500") matches the same amount with a unit ("500mg").
  return /^[\d.]+$/.test(a) ? b.replace(/[a-z].*$/, '') !== a : a !== b;
}

/** -1 keeps the spoken name; -2 means the doctor still has to choose. */
export const initialChoices = (p: VoiceProposal): number[] => p.medications.map((m) => {
  if (m.candidates.length === 0) return -1;
  if (m.sure === false) return -2;
  return m.candidates.length === 1 && !strengthDiffers(m.strength, m.candidates[0].strength) ? 0 : -2;
});

export function applyProposal(c: PrescriptionContent, p: VoiceProposal, choice: number[], use: boolean[]): PrescriptionContent {
  const next = { ...c };
  // Entries already on the sheet are not added twice.
  for (const [k] of PRESCRIPTION_TEXT) if (p[k]) next[k] = k === 'followUp' ? c.followUp || p.followUp : addLines(c[k], lines(p[k]));
  next.medications = [...c.medications, ...p.medications.flatMap((m, i) => {
    if (!use[i]) return [];
    const x = m.candidates[choice[i]];
    const { spoken, candidates, ...med } = m;
    return [x ? { ...med, brand: x.brand, generic: x.generic, form: x.form, strength: x.strength || med.strength } : med];
  })];
  return next;
}

/** A doctor's own reusable prescription, such as "Common cold, adult". */
export interface RxTemplate { id: string; name: string; content: PrescriptionContent }
/** A medicine with the dose this doctor usually writes. */
export interface QuickMedicine extends Medication { count: number; pinned: boolean }
export interface QuickText { text: string; count: number; pinned: boolean }
/** One-tap entries, and more names to search in. */
export interface QuickPicks { medicines: QuickMedicine[]; tests: QuickText[]; advice: QuickText[]; own: { tests: string[]; advice: string[] }; moreTests: string[] }
export type Pin = { kind: 'medicine'; medicine: Medication; pinned: boolean } | { kind: 'test' | 'advice'; text: string; pinned: boolean };
export interface OwnItem { id: string; kind: string; text: string }
export type MedicineInput = Pick<Medicine, 'brand' | 'generic' | 'strength' | 'form'>;
/** What the doctor added. Only they see it. */
export interface OwnItems { medicines: Medicine[]; medicineTotal: number; tests: OwnItem[]; advice: OwnItem[] }
export interface CatalogState { connected: boolean; medicines: number; tests: number; updatedAt: string | null; failed: boolean }

export interface Stats { today: number; open: number; patients: number; prescriptions: number; }

export interface AuthOptions { sms: boolean; email: boolean; google: boolean; /** Set in the desktop app: whether the doctor still has to make the account. */ desktop?: 'new' | 'ready'; }
export interface Target { mobile?: string; email?: string; }
export type AuthResult =
  | { token: string; doctor: Doctor; signupToken?: undefined }
  | { signupToken: string; suggested: { name: string; email: string; mobile: string }; token?: undefined };
export const SIGNUP_FIELDS = [
  ['name', 'Full name'], ['qualifications', 'Degrees'], ['specialty', 'Specialty'], ['bmdc', 'BMDC registration no.'],
  ['chamberName', 'Chamber name'], ['chamberAddress', 'Chamber address'], ['code', 'Registration code'],
] as const;

/** "local" is the free Bengali engine on the server; "gemini" is paid and handles mixed language. */
export type Engine = 'local' | 'gemini';

export interface Delivery {
  id: string; channel: 'email' | 'whatsapp'; recipient: string;
  /** SENT: the provider accepted it. LINK: WhatsApp was opened for the doctor to press send. */
  status: 'SENT' | 'LINK' | 'FAILED'; error: string; createdAt: string;
}
export interface HistoryItem extends Prescription {
  patient: Patient | null;
  deliveries: Delivery[];
  /** A newer finalized version exists. */
  superseded: boolean;
}
export interface SendResult { delivery: Delivery; /** Open this to finish sending in WhatsApp. */ openUrl?: string }

/** How a doctor's prescriptions are sent. Secrets are write-only: the server only says whether one is saved. */
export interface DeliverySettings {
  email: { mode: 'off' | 'server' | 'smtp'; host: string; port: number; user: string; from: string; hasPassword: boolean };
  whatsapp: { mode: 'off' | 'link' | 'cloud'; phoneNumberId: string; template: string; language: string; hasToken: boolean };
  /** Whether this server has its own mailbox for the "server" mode. */
  serverEmail: boolean;
}
export type DeliveryInput = {
  email: Omit<DeliverySettings['email'], 'hasPassword'> & { password?: string };
  whatsapp: Omit<DeliverySettings['whatsapp'], 'hasToken'> & { token?: string };
};
