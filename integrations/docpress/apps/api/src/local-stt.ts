import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { ask, hasHelper } from './helper';
import { labelWords, turns } from './voice-id';

/** Free Bengali speech-to-text on this server (sherpa-onnx). It transcribes only; English words are mostly lost. */
export const modelDir = () => process.env.STT_MODEL_DIR || './models/bn';
export const MODEL_FILES = ['encoder.onnx', 'decoder.onnx', 'joiner.onnx', 'tokens.txt'];
export const localSttInstalled = () => MODEL_FILES.every((f) => existsSync(join(modelDir(), f)));

let recognizer: any;
function load() {
  if (recognizer) return recognizer;
  if (!localSttInstalled()) throw new Error('local speech model is not installed (scripts/fetch-model.sh)');
  const { OnlineRecognizer } = require('sherpa-onnx-node');
  recognizer = new OnlineRecognizer({
    featConfig: { sampleRate: 16000, featureDim: 80 },
    modelConfig: {
      transducer: { encoder: join(modelDir(), 'encoder.onnx'), decoder: join(modelDir(), 'decoder.onnx'), joiner: join(modelDir(), 'joiner.onnx') },
      tokens: join(modelDir(), 'tokens.txt'), numThreads: 2, provider: 'cpu',
    },
    // Only live streams act on these: a pause closes the phrase.
    enableEndpoint: true, rule1MinTrailingSilence: 2.4, rule2MinTrailingSilence: 1, rule3MinUtteranceLength: 25,
  });
  return recognizer;
}

/** Silence after the last word. With half a second the engine drops short endings, such as "দিন" of "সাত দিন". */
const TAIL = 16000;

/** Any recorded format to 16 kHz mono samples. The temporary copy is removed straight away. */
export async function samples(data: Buffer): Promise<Float32Array> {
  if (hasHelper) return ask<Float32Array>('audio', { data }, 60_000);
  const tmp = await mkdtemp(join(tmpdir(), 'stt-'));
  try {
    const file = join(tmp, 'audio');
    await writeFile(file, data, { mode: 0o600 });
    const { stdout } = await promisify(execFile)('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '16000', '-f', 's16le', 'pipe:1'], { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024, timeout: 60_000 });
    return Float32Array.from({ length: stdout.length >> 1 }, (_, i) => stdout.readInt16LE(i * 2) / 32768);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

interface Word { text: string; at: number }
/** Words with the time they were spoken, in samples from the start of the stream. */
function wordsOf(r: { tokens?: string[]; timestamps?: number[]; start_time?: number }): Word[] {
  const out: Word[] = [];
  let fresh = true;
  (r.tokens ?? []).forEach((token, i) => {
    const at = Math.round(((r.start_time ?? 0) + (r.timestamps?.[i] ?? 0)) * 16000);
    for (const [n, piece] of token.split(' ').entries()) {
      if (n > 0) fresh = true;
      if (!piece) continue;
      if (fresh) out.push({ text: piece, at }); else out[out.length - 1].text += piece;
      fresh = false;
    }
  });
  return out;
}

/** With the doctor's voice, each line says who spoke: "Doctor: ..." or "Patient: ...". */
export async function transcribeLocal(data: Buffer, doctor?: number[] | null): Promise<string> {
  if (process.env.AI_PROVIDER === 'fake') return '[FAKE LOCAL TRANSCRIPT]';
  const r = load();
  const started = Date.now();
  const stream = r.createStream();
  const audio = await samples(data);
  stream.acceptWaveform({ sampleRate: 16000, samples: audio });
  stream.acceptWaveform({ sampleRate: 16000, samples: new Float32Array(TAIL) });
  stream.inputFinished();
  for (let i = 0; r.isReady(stream); i++) {
    r.decode(stream);
    // Let other requests through during a long part.
    if (i % 10 === 9) await new Promise((done) => setImmediate(done));
  }
  console.log(`stt local ok ${Date.now() - started}ms`);
  const result = r.getResult(stream);
  return doctor ? labelWords(wordsOf(result), turns(audio, doctor)) : String(result.text ?? '').trim();
}

/** Recognises speech while it is being spoken. Audio is 16 kHz mono, 16-bit. */
export class LiveStt {
  private r = process.env.AI_PROVIDER === 'fake' ? null : load();
  private stream = this.r?.createStream();
  /** Words of finished phrases that have not been handed over yet. */
  private done: Word[] = [];
  /** Words of the current phrase already handed over. */
  private taken = 0;
  /** How many of the current words were already given to fresh(), and words handed over before that. */
  private given = 0;
  private over: string[] = [];
  private fakeSamples = 0;
  /** Recent sound, kept in memory only, to tell who spoke the words not handed over yet. */
  private sound: Float32Array[] = [];
  private soundFrom = 0;
  private heard = 0;

  constructor(private doctor: number[] | null = null) {}

  /** Returns true when the text changed. */
  push(pcm: Buffer): boolean {
    if (!this.r) { this.fakeSamples += pcm.length >> 1; return this.fakeSamples >= 1600; }
    const before = this.text();
    this.accept(Float32Array.from({ length: pcm.length >> 1 }, (_, i) => pcm.readInt16LE(i * 2) / 32768));
    this.decode();
    return this.text() !== before;
  }

  private accept(x: Float32Array) {
    this.stream.acceptWaveform({ sampleRate: 16000, samples: x });
    this.heard += x.length;
    if (this.doctor) this.sound.push(x);
  }

  private words(): Word[] {
    return [...this.done, ...wordsOf(this.r.getResult(this.stream)).slice(this.taken)];
  }

  /** Everything heard since the last take(), without speakers. */
  text(): string {
    if (!this.r) return this.fakeSamples >= 1600 ? 'তিন দিন ধরে জ্বর সিবিসি করাবেন' : '';
    return this.words().map((w) => w.text).join(' ');
  }

  /** Words of finished phrases, or everything but the word still being spoken. */
  settled(open = false): string {
    if (!this.r) return this.text();
    const all = this.words();
    return all.slice(0, open ? Math.max(this.done.length, all.length - 1) : this.done.length).map((w) => w.text).join(' ');
  }

  /** Each settled word once, for filling fields as the talk goes on. Empty until there are at least "min" new ones. */
  fresh(open: boolean, min: number): string {
    const all = this.settled(open).split(' ').filter(Boolean);
    const out = [...this.over, ...all.slice(this.given)];
    if (out.length < min) return '';
    this.over = [];
    this.given = Math.max(this.given, all.length);
    return out.join(' ');
  }

  /** Hands over the text so far. With end, the last word is waited for; without, a word still being spoken is left for next time. */
  take(end: boolean): string {
    if (!this.r) { const t = this.text(); this.over.push(...t.split(' ').filter(Boolean).slice(this.given)); this.given = 0; this.fakeSamples = 0; return t; }
    if (end) { this.accept(new Float32Array(TAIL)); this.decode(); }
    const open = wordsOf(this.r.getResult(this.stream)).slice(this.taken);
    const now = end || !open.length ? open : open.slice(0, -1);
    const out = [...this.done, ...now];
    this.done = [];
    this.taken += now.length;
    this.over.push(...out.slice(this.given).map((w) => w.text));
    this.given = Math.max(0, this.given - out.length);
    const text = this.doctor ? this.label(out) : out.map((w) => w.text).join(' ');
    this.trim(end ? this.heard : open[now.length]?.at ?? this.heard);
    return text;
  }

  private label(words: Word[]): string {
    if (!words.length) return '';
    const x = new Float32Array(this.sound.reduce((n, s) => n + s.length, 0));
    let at = 0;
    for (const s of this.sound) { x.set(s, at); at += s.length; }
    return labelWords(words.map((w) => ({ ...w, at: w.at - this.soundFrom })), turns(x, this.doctor!));
  }

  /** Forgets sound that is no longer needed, except two seconds for context. */
  private trim(upTo: number) {
    while (this.sound.length && this.soundFrom + this.sound[0].length < upTo - 32000) this.soundFrom += this.sound.shift()!.length;
  }

  private decode() {
    while (this.r.isReady(this.stream)) this.r.decode(this.stream);
    if (!this.r.isEndpoint(this.stream)) return;
    this.done = this.words();
    this.taken = 0;
    this.r.reset(this.stream);
  }
}
