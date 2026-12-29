import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Speaker } from '@docpress/shared';
import { seal, unseal } from './audio-store';
import { db } from './core';

/*
 * Tells the doctor's voice from everyone else's, on this server (sherpa-onnx).
 * Only a list of numbers describing the voice is kept. The recording is not.
 */
const RATE = 16000;
const modelFile = () => join(process.env.SPEAKER_MODEL_DIR || './models/speaker', 'model.onnx');
const fake = () => process.env.AI_PROVIDER === 'fake';
export const voiceInstalled = () => fake() || existsSync(modelFile());

/** Above YES it is the doctor, below NO it is someone else, and in between it is left unmarked. */
const YES = 0.68, NO = 0.5;
/** A new sample less alike than this is taken for a different person. */
const SAME_PERSON = 0.5;
const MAX_PRINTS = 40;

let extractor: any;
function embed(samples: Float32Array): number[] {
  if (!extractor) {
    const { SpeakerEmbeddingExtractor } = require('sherpa-onnx-node');
    extractor = new SpeakerEmbeddingExtractor({ model: modelFile(), numThreads: 2, provider: 'cpu' });
  }
  const s = extractor.createStream();
  s.acceptWaveform({ sampleRate: RATE, samples });
  s.inputFinished();
  return unit(Array.from(extractor.compute(s, false) as Float32Array));
}
const unit = (v: number[]) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
const alike = (a: number[], b: number[]) => a.reduce((t, x, i) => t + x * b[i], 0);
const mean = (list: number[][]) => unit(list[0].map((_, i) => list.reduce((t, v) => t + v[i], 0)));

/** Stretches of sound between pauses, in samples. */
function speech(x: Float32Array, pause = 0.3): [number, number][] {
  const step = RATE / 50;
  const level: number[] = [];
  for (let i = 0; i + step <= x.length; i += step) { let t = 0; for (let j = i; j < i + step; j++) t += x[j] * x[j]; level.push(Math.sqrt(t / step)); }
  if (!level.length) return [];
  const sorted = [...level].sort((a, b) => a - b);
  const loud = sorted[Math.floor(sorted.length * 0.95)];
  const floor = Math.max(0.004, Math.min(loud * 0.12, sorted[Math.floor(sorted.length * 0.1)] * 4 + 0.002));
  const out: [number, number][] = [];
  let from = -1, last = -1;
  level.forEach((v, i) => {
    if (v < floor) return;
    if (from < 0) from = i;
    else if ((i - last) * 0.02 > pause) { out.push([from * step, (last + 1) * step]); from = i; }
    last = i;
  });
  if (from >= 0) out.push([from * step, (last + 1) * step]);
  return out.filter(([a, b]) => b - a >= RATE * 0.12);
}

/** Voice prints from one training recording, one for about every three seconds of speech. */
export function printsFrom(x: Float32Array): { prints: number[][]; seconds: number } {
  const parts = speech(x);
  const seconds = parts.reduce((t, [a, b]) => t + (b - a), 0) / RATE;
  const joined = new Float32Array(parts.reduce((t, [a, b]) => t + (b - a), 0));
  let at = 0;
  for (const [a, b] of parts) { joined.set(x.subarray(a, b), at); at += b - a; }
  const size = 3 * RATE;
  const prints: number[][] = [];
  for (let i = 0; i + size <= joined.length; i += size) prints.push(embed(joined.slice(i, i + size)));
  return { prints, seconds };
}

export class VoiceError extends Error {}
const cache = new Map<string, number[] | null>();

async function saved(doctorId: string): Promise<{ prints: number[][]; samples: number } | null> {
  const row = await db.voiceProfile.findUnique({ where: { doctorId } });
  return row ? { prints: JSON.parse(unseal(Buffer.from(row.prints)).toString()), samples: row.samples } : null;
}

/** The doctor's average voice, or null when it has not been taught or cannot be used. */
export async function doctorVoice(doctorId: string): Promise<number[] | null> {
  if (fake() || !voiceInstalled()) return null;
  if (!cache.has(doctorId)) {
    try {
      const v = await saved(doctorId);
      cache.set(doctorId, v?.prints.length ? mean(v.prints) : null);
    } catch (e) {
      console.error('voice profile unreadable', (e as Error).message);
      return null;
    }
  }
  return cache.get(doctorId)!;
}

export async function addVoice(doctorId: string, x: Float32Array): Promise<number | null> {
  const { prints, seconds } = fake() ? { prints: [[1, 0]], seconds: 20 } : printsFrom(x);
  if (seconds < 9 || !prints.length) throw new VoiceError(`Only ${Math.round(seconds)} seconds of speech were heard. Read the whole text aloud, close to the microphone.`);
  const own = mean(prints);
  if (prints.some((p) => alike(p, own) < SAME_PERSON)) throw new VoiceError('More than one voice was heard. Record again in a quiet place, alone.');
  const old = await saved(doctorId);
  const match = old?.prints.length ? alike(own, mean(old.prints)) : null;
  if (match !== null && match < SAME_PERSON) throw new VoiceError('This does not sound like the saved voice. If the saved one is wrong, remove it and start again.');
  const all = [...(old?.prints ?? []), ...prints].slice(-MAX_PRINTS);
  const data = { prints: new Uint8Array(seal(Buffer.from(JSON.stringify(all)))), samples: (old?.samples ?? 0) + 1 };
  await db.voiceProfile.upsert({ where: { doctorId }, create: { doctorId, ...data }, update: data });
  cache.delete(doctorId);
  return match;
}

export async function removeVoice(doctorId: string) {
  await db.voiceProfile.deleteMany({ where: { doctorId } });
  cache.delete(doctorId);
}

export interface Turn { from: number; to: number; speaker: Speaker }

/** Who speaks when, in samples. Short sounds take the speaker on both sides, if they agree. */
export function turns(x: Float32Array, doctor: number[]): Turn[] {
  const out: Turn[] = [];
  const size = 1.5 * RATE, hop = 0.75 * RATE;
  for (const [a, b] of speech(x)) {
    if (b - a < 0.7 * RATE) { out.push({ from: a, to: b, speaker: '' }); continue; }
    const marks: number[] = [];
    for (let i = a; i === a || i + size <= b; i += hop) marks.push(alike(embed(x.slice(i, Math.min(b, i + size))), doctor));
    // A window that straddles a change scores in the middle, so it follows its neighbours.
    const clear = marks.map((m): Speaker => (m >= YES ? 'Doctor' : m <= NO ? 'Patient' : ''));
    const who = clear.map((w, i): Speaker => {
      if (w) return w;
      const likely: Speaker = marks[i] >= (YES + NO) / 2 ? 'Doctor' : 'Patient';
      return clear[i - 1] === likely || clear[i + 1] === likely ? likely : '';
    });
    who.forEach((w, i) => {
      const from = i === 0 ? a : a + i * hop + hop / 2;
      const to = i === who.length - 1 ? b : a + (i + 1) * hop + hop / 2;
      out.push({ from, to, speaker: w });
    });
  }
  out.forEach((t, i) => { if (!t.speaker && t.to - t.from < 0.75 * RATE && out[i - 1]?.speaker && out[i - 1].speaker === out.slice(i + 1).find((n) => n.speaker)?.speaker) t.speaker = out[i - 1].speaker; });
  return out;
}

/** Joins words into lines, a new one for each change of speaker. "at" is in samples from the start of the audio. */
export function labelWords(words: { text: string; at: number }[], who: Turn[]): string {
  // Speech recognisers report a word slightly after it starts.
  const speakerAt = (at: number): Speaker => {
    const t = who.find((w) => at >= w.from && at < w.to) ?? who.reduce<Turn | undefined>((best, w) => (!best || gap(w, at) < gap(best, at) ? w : best), undefined);
    return t?.speaker ?? '';
  };
  const gap = (t: Turn, at: number) => (at < t.from ? t.from - at : at - t.to);
  const lines: { speaker: Speaker; words: string[] }[] = [];
  for (const w of words) {
    const speaker = speakerAt(w.at);
    const last = lines.at(-1);
    if (last && last.speaker === speaker) last.words.push(w.text); else lines.push({ speaker, words: [w.text] });
  }
  // One stray word between two turns of the same person is almost always theirs.
  for (let i = 1; i < lines.length - 1; i++) if (lines[i].words.length === 1 && lines[i - 1].speaker === lines[i + 1].speaker) {
    lines[i - 1].words.push(...lines[i].words, ...lines[i + 1].words);
    lines.splice(i, 2); i--;
  }
  return lines.map((l) => (l.speaker ? `${l.speaker}: ` : '') + l.words.join(' ')).join('\n');
}

/** For Gemini: when the doctor is heard, as "0:04-0:09". The voice itself is never sent. */
export function doctorTimes(x: Float32Array, doctor: number[]): string {
  const clock = (n: number) => `${Math.floor(n / RATE / 60)}:${String(Math.floor(n / RATE) % 60).padStart(2, '0')}`;
  const list: Turn[] = [];
  for (const t of turns(x, doctor)) { const last = list.at(-1); if (last && last.speaker === t.speaker) last.to = t.to; else list.push({ ...t }); }
  return list.filter((t) => t.speaker === 'Doctor').map((t) => `${clock(t.from)}-${clock(t.to)}`).join(', ');
}
