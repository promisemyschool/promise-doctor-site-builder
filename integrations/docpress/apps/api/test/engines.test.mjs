// The real voice and photo engines, on made-up samples. Skipped where the models or macOS voices are missing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const voice = require('../dist/voice-id.js'), stt = require('../dist/local-stt.js'), ocr = require('../dist/reader/ocr.js');
const { parsePrescriptionText } = require('../dist/reader/parse-text.js'), { MedicineIndex } = require('../dist/reader/medicine-index.js');
const { findBrowser } = require('../dist/pdf.js');

const med = (id, brand, strength, form) => ({ id, brandNameEn: brand, brandNameBn: null, strength, dosageForm: form, genericNameEn: null });
const index = new MedicineIndex([med('1', 'Napa', '500 mg', 'Tablet'), med('2', 'Seclo', '20 mg', 'Capsule'), med('3', 'Seclo', '40 mg', 'Capsule')]);

test('an amount the doctor did not say is dropped', () => {
  const { doseWasSaid } = require('../dist/ai.js');
  const t = 'Doctor: Napa 500 দিনে তিনবার, ভরা পেটে। Seclo একটা করে সকালে। Tusca দুই চামচ';
  for (const w of ['', '1 tablet', 'Napa 500', 'দিনে তিনবার', '500']) assert.equal(doseWasSaid(w, t), false, w);
  for (const w of ['একটা করে', 'দুই চামচ']) assert.equal(doseWasSaid(w, t), true, w);
});

test('text beside a medicine is not taken for its dose', () => {
  const r = parsePrescriptionText('Tab. Napa 500 mg\nFever 3 days\n1+0+1 5 days\nCap. Seclo 20 mg\n?+0+1', index);
  assert.deepEqual(r.medicines.map((m) => [m.name, m.frequency, m.duration]), [['Napa', '1+0+1', '5 days'], ['Seclo', '', '']]); // an unread dose stays empty
});

let voices = '';
try { voices = execFileSync('say', ['-v', '?'], { encoding: 'utf8' }); } catch { /* not a Mac */ }
const ready = /Lekha/.test(voices) && /Rishi/.test(voices) && existsSync('models/speaker/model.onnx') && stt.localSttInstalled();
test('the doctor is told apart from a patient, live and from a recording', { skip: !ready && 'needs the models and macOS voices' }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'voices-'));
  try {
    const say = (name, who, text) => { execFileSync('say', ['-v', who, '-o', join(dir, `${name}.aiff`), text]); return join(dir, `${name}.aiff`); };
    const pcm = (f) => execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 's16le', 'pipe:1'], { maxBuffer: 1e8 });
    const floats = (b) => Float32Array.from({ length: b.length >> 1 }, (_, i) => b.readInt16LE(i * 2) / 32768);
    const train = say('t', 'Lekha', 'आमि एकजोन डाक्तार। आज आमि आमार कोन्ठो शेखाच्छि। आपनार कि शमश्शा होच्छे बोलून। ओशुध नियोमितो खाबेन। बेशी कोरे पानी खाबेन एबोंग बिस्राम नेबेन।');
    const parts = [say('a', 'Lekha', 'आपनार कि शमश्शा होच्छे बोलून। कोतो दिन धोरे जॉर आछे'), say('b', 'Rishi', 'tin din dhore jor aar kashi. raate ghoom hoy na. maatha betha kore'), say('c', 'Lekha', 'बेशी कोरे पानी खाबेन। शात दिन पोर आबार आशबेन')];
    const visit = join(dir, 'v.wav');
    execFileSync('ffmpeg', ['-v', 'error', ...parts.flatMap((p) => ['-i', p]), '-filter_complex', '[0]aresample=16000,apad=pad_dur=0.5[a];[1]aresample=16000,apad=pad_dur=0.5[b];[2]aresample=16000[c];[a][b][c]concat=n=3:v=0:a=1', '-ac', '1', visit]);
    const { prints } = voice.printsFrom(floats(pcm(train)));
    const sum = prints[0].map((_, i) => prints.reduce((t, p) => t + p[i], 0)), n = Math.hypot(...sum), doctor = sum.map((x) => x / n);
    const speakers = (text) => text.split('\n').map((l) => l.split(':')[0]);
    assert.deepEqual(speakers(await stt.transcribeLocal(readFileSync(visit), doctor)), ['Doctor', 'Patient', 'Doctor']);
    const live = new stt.LiveStt(doctor), b = pcm(visit);
    const plain = new stt.LiveStt();
    for (let i = 0; i < b.length; i += 3200) { live.push(b.subarray(i, i + 3200)); plain.push(b.subarray(i, i + 3200)); }
    const text = live.take(true);
    assert.deepEqual(speakers(text), ['Doctor', 'Patient', 'Doctor']);
    assert.equal(text.replace(/(Doctor|Patient): /g, '').replace(/\n/g, ' '), plain.take(true)); // same words, nothing lost
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a printed prescription is read without leaving this computer', { skip: !ocr.readerInstalled() && 'needs the reader and Chrome' }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'rx-'));
  try {
    const page = 'data:text/html,' + encodeURIComponent('<body style="font:28px Arial;background:white;padding:30px"><p>Date: 12/12/2026</p><p>1. Tab. Napa 500 mg</p><p>1+0+1 &nbsp; 5 days</p><p>2. Cap. Seclo 20 mg</p><p>1+0+1 &nbsp; 14 days</p><p>CBC</p><p>Follow up after 7 days</p>');
    execFileSync(findBrowser(), ['--headless=new', '--hide-scrollbars', '--window-size=800,700', `--user-data-dir=${dir}/p`, `--screenshot=${dir}/a.png`, page], { stdio: 'ignore' });
    const jpg = execFileSync('ffmpeg', ['-v', 'error', '-i', `${dir}/a.png`, '-f', 'image2', '-c:v', 'mjpeg', 'pipe:1'], { maxBuffer: 1e8 });
    const text = await ocr.readTextOnDevice(jpg);
    const r = parsePrescriptionText(text, index);
    assert.deepEqual(r.medicines.map((m) => [m.name, m.strength, m.frequency, m.duration]), [['Napa', '500 mg', '1+0+1', '5 days'], ['Seclo', '20 mg', '1+0+1', '14 days']], text);
    assert.deepEqual(r.tests, ['CBC']);
    assert.equal(r.followUp, 'After 7 days');
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }); }
});
