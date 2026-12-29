import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createServer as createTcp } from 'node:net';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { io } from 'socket.io-client';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';
import { createHash } from 'node:crypto';
import shared from '@docpress/shared';

// "pnpm test" runs this file twice: as online, and with patient fields encrypted as in the desktop app.
const locked = process.env.TEST_LOCKED === '1', P = locked ? 413 : 411, uploads = `/tmp/docpress-test-${locked ? 'locked' : 'uploads'}`;
const url = new URL(process.env.DATABASE_URL);
url.pathname = locked ? '/docpress_test_locked' : '/docpress_test';
const env = { ...process.env, DATABASE_URL: url.href, PORT: `${P}1`, AI_PROVIDER: 'fake', RECORD_KEY: locked ? 'cd'.repeat(32) : '', UPLOAD_DIR: uploads, AUDIO_KEY: 'ab'.repeat(32), AUTH_RATE_LIMIT: '100', SMS_PROVIDER: 'mock', SMTP_HOST: '', MEDIREVIEWZ_URL: '', MEDIREVIEWZ_KEY_ID: '', MEDIREVIEWZ_SECRET: '', GA_API_SECRET: '', GOOGLE_CLIENT_ID: 'test-client', GOOGLE_CLIENT_SECRET: 'test-secret', GOOGLE_STAND_IN_URL: `http://127.0.0.1:${P}4`, WHATSAPP_API_URL: `http://127.0.0.1:${P}3/v1`, API_PUBLIC_URL: `http://127.0.0.1:${P}1` };
const base = `http://127.0.0.1:${P}1`;
let server, socket, log = '';
const codeFor = (to) => until(() => [...log.matchAll(new RegExp(`mock\\] ${to} code=(\\d{6})`, 'g'))].at(-1)?.[1]);
const events = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn) => { for (let i = 0; i < 80; i++) { const v = await fn(); if (v) return v; await sleep(100); } assert.fail('timed out'); };
const audio = () => { const f = new FormData(); f.append('audio', new Blob([new Uint8Array(100)], { type: 'audio/webm' }), 'a.webm'); return f; };
const chunk = (clientId) => { const f = audio(); f.append('clientId', clientId); f.append('seq', '0'); return f; };

let token;
const device = (id) => shared.createClient({ baseUrl: base, deviceId: id, getToken: () => token });
const laptop = device('laptop'), phone = device('phone');
const someMobile = () => `017${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;
const psql = (sql) => execFileSync('psql', [url.href, '-qc', sql]);
const status = (n) => (e) => e.status === n;

before(async () => {
  execFileSync('node', ['../../node_modules/prisma/build/index.js', 'migrate', 'deploy'], { env, stdio: 'pipe' });
  server = spawn('node', ['dist/main.js'], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  server.stdout.on('data', (d) => { log += d; });
  await until(() => fetch(base + '/me').then(() => true, () => false));
  const reg = await laptop.register({ email: `doc${Date.now()}@example.test`, password: 'test-password-1', name: 'Dr Test', code: env.REGISTRATION_CODE });
  token = reg.token;
  socket = io(base, { auth: { token }, transports: ['websocket'] });
  socket.on('session.changed', (e) => events.push(e.sessionId));
  await new Promise((r) => socket.on('connect', r));
  token = reg.token;
  assert.equal(reg.doctor.engine, 'local'); // the free engine is the default
  await laptop.updateMe({ engine: 'gemini' });
});
const ears = []; // closed even when a test fails, or the run would never end
after(() => { socket?.close(); ears.forEach((l) => l.close()); server?.kill(); });

let session, patient, rx;

test('two devices share a session and only one records', async () => {
  patient = await laptop.createPatient({ name: 'Test Patient', phone: '', age: 30, gender: 'F', weightKg: null, allergies: '', conditions: '', medications: '' });
  session = await laptop.createSession(patient.id);
  await until(() => events.includes(session.id));
  assert.equal((await phone.sessions())[0].id, session.id);
  await assert.rejects(laptop.recording(session.id, 'start'), status(400)); // no consent
  await laptop.recording(session.id, 'start', true);
  await assert.rejects(phone.recording(session.id, 'start', true), status(409));
  assert.equal((await phone.recording(session.id, 'takeover')).recordingDeviceId, 'phone');
  await assert.rejects(laptop.recording(session.id, 'heartbeat'), status(409));
});

test('retried chunk is stored once and produces a transcript and summary', async () => {
  await phone.uploadChunk(session.id, chunk('chunk-0001'));
  await phone.uploadChunk(session.id, chunk('chunk-0001'));
  const s = await until(async () => { const s = await laptop.session(session.id); return s.summary.chiefComplaint && s; });
  assert.equal(s.chunks.length, 1);
  assert.equal(s.chunks[0].status, 'DONE');
});

test('summary edits from a stale device are rejected', async () => {
  const rev = (await laptop.session(session.id)).summary.chiefComplaint.rev;
  await phone.editSummary(session.id, 'chiefComplaint', 'Corrected by doctor', rev);
  await assert.rejects(laptop.editSummary(session.id, 'chiefComplaint', 'stale', rev), status(409));
  assert.equal((await laptop.session(session.id)).summary.chiefComplaint.value, 'Corrected by doctor');
});

test('dictation only proposes; finalize validates, happens once, and is immutable', async () => {
  rx = await phone.createPrescription(session.id);
  const already = rx.content.medications; // heard in the visit
  const proposal = await phone.voice(rx.id, audio());
  assert.equal(proposal.medications[0].candidates.length, 2); // tablet and syrup: doctor chooses
  assert.deepEqual((await laptop.session(session.id)).prescriptions[0].content.medications, already);

  const med = { brand: 'Sample Para', generic: '', strength: '500 mg', form: 'Tablet', dose: '1', frequency: '', duration: '5 days', instructions: '' };
  let content = { ...rx.content, medications: [med] };
  rx = await phone.savePrescription(rx.id, content, rx.revision);
  await assert.rejects(laptop.savePrescription(rx.id, content, rx.revision - 1), status(409));
  await assert.rejects(laptop.finalize(rx.id, rx.revision), status(400)); // frequency missing
  content = { ...content, medications: [{ ...med, frequency: '3 times daily' }] };
  rx = await laptop.savePrescription(rx.id, content, rx.revision);

  const results = await Promise.allSettled([laptop.finalize(rx.id, rx.revision), phone.finalize(rx.id, rx.revision)]);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  await assert.rejects(laptop.savePrescription(rx.id, content, rx.revision), status(409));
  const amendment = await laptop.createPrescription(session.id);
  assert.equal(amendment.version, 2);
  const history = await laptop.history(patient.id);
  assert.equal(history.length, 1);
  assert.match(shared.prescriptionHtml(history[0]), /Sample Para/);
});

test("another doctor cannot read this doctor's data", async () => {
  const mine = token;
  token = (await laptop.register({ email: `other${Date.now()}@example.test`, password: 'test-password-1', name: 'Dr Other', code: env.REGISTRATION_CODE })).token;
  await assert.rejects(laptop.session(session.id), status(404));
  await assert.rejects(laptop.history(patient.id), status(404));
  await assert.rejects(laptop.createSession(patient.id), status(404));
  token = mine;
});

test('CSV import skips duplicates and closed sessions are read-only', async () => {
  const csv = 'brand,generic,strength,form,manufacturer\n"Test, Brand",G,1 mg,Tablet,M\n"Test, Brand",G,1 mg,Tablet,M\n';
  assert.deepEqual(await laptop.importMedicines(csv), { added: 1, skipped: 1 });
  await laptop.closeSession(session.id, 'CLOSED');
  await assert.rejects(phone.recording(session.id, 'start', true), status(409));
});

test('stored audio is encrypted', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const dir = `${uploads}/${session.id}`;
  assert.equal(readFileSync(`${dir}/${readdirSync(dir)[0]}`).subarray(0, 4).toString(), 'DPE1');
});

test('health, stats and security headers', async () => {
  const res = await fetch(base + '/health');
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.ok((await laptop.stats()).patients >= 1);
});

test('changing the password revokes old tokens', async () => {
  const old = token;
  await assert.rejects(laptop.changePassword('wrong-password', 'new-password-1'), status(400));
  const next = (await laptop.changePassword('test-password-1', 'new-password-1')).token;
  await assert.rejects(laptop.me(), status(401));
  token = next;
  await laptop.me();
  await laptop.logoutAll();
  await assert.rejects(laptop.me(), status(401));
  assert.notEqual(old, next);
});

test('a chosen product never keeps a strength it does not have', () => {
  const syrup = { id: '1', brand: 'X', generic: '', strength: '120 mg/5 ml', form: 'Syrup' };
  const tablet = { id: '2', brand: 'X', generic: '', strength: '500 mg', form: 'Tablet' };
  assert.equal(shared.strengthDiffers('500', '500 mg'), false);
  assert.equal(shared.strengthDiffers('500 milligram', '500 mg'), false);
  assert.equal(shared.strengthDiffers('500 mg', syrup.strength), true);
  const med = { spoken: 'X', brand: 'X', generic: '', strength: '500 mg', form: '', dose: '1', frequency: 'x', duration: 'y', instructions: '' };
  const proposal = (candidates) => ({ ...shared.emptyContent(), heard: '', medications: [{ ...med, candidates }] });
  assert.deepEqual(shared.initialChoices(proposal([tablet])), [0]);
  assert.deepEqual(shared.initialChoices(proposal([syrup])), [-2]);
  const out = shared.applyProposal(shared.emptyContent(), proposal([tablet, syrup]), [1], [true]);
  assert.equal(out.medications[0].strength, '120 mg/5 ml');
});

test('mobile OTP registers an invited doctor, then signs them in', async () => {
  const mobile = `017${String(Date.now()).slice(-8)}`;
  await assert.rejects(laptop.otpRequest({ mobile: '12345' }), status(400));
  await laptop.otpRequest({ mobile: '+88' + mobile });
  await assert.rejects(laptop.otpRequest({ mobile }), status(429));
  const code = await codeFor(mobile);
  await assert.rejects(laptop.otpVerify({ mobile }, code === '000000' ? '000001' : '000000'), status(400));
  const first = await laptop.otpVerify({ mobile }, code);
  assert.ok(first.signupToken && !first.token);
  await assert.rejects(laptop.otpVerify({ mobile }, code), status(400)); // single use
  await assert.rejects(laptop.signup({ signupToken: first.signupToken, name: 'Dr Mobile', code: 'nope' }), status(403));
  const made = await laptop.signup({ signupToken: first.signupToken, name: 'Dr Mobile', code: env.REGISTRATION_CODE });
  assert.equal(made.doctor.mobile, mobile);
  assert.equal(made.doctor.hasPassword, false);
});

test('five wrong guesses kill a code', async () => {
  const email = `guess${Date.now()}@example.test`;
  await laptop.otpRequest({ email });
  const code = await codeFor(email);
  const wrong = code === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i++) await assert.rejects(laptop.otpVerify({ email }, wrong), status(400));
  await assert.rejects(laptop.otpVerify({ email }, code), status(400));
});

test('proving an email removes a password set without owning it', async () => {
  const email = `claim${Date.now()}@example.test`;
  const squatter = (await laptop.register({ email, password: 'squatter-password', name: 'Squatter', code: env.REGISTRATION_CODE })).token;
  await laptop.otpRequest({ email });
  const owner = await laptop.otpVerify({ email }, await codeFor(email));
  await assert.rejects(laptop.login(email, 'squatter-password'), status(401));
  token = squatter;
  await assert.rejects(laptop.me(), status(401));
  token = owner.token;
  assert.equal((await laptop.me()).emailVerified, true);
});

test('Google sign-in only returns to known addresses', async () => {
  const start = (back) => fetch(laptop.googleUrl(back, 'a'.repeat(64)), { redirect: 'manual' });
  assert.equal((await start('https://evil.example/auth')).status, 400);
  const ok = await start('docpress://auth');
  assert.equal(ok.status, 302);
  assert.match(ok.headers.get('location'), /^http:\/\/127\.0\.0\.1:41[13]4\/auth.*code_challenge=/);
  await assert.rejects(laptop.googleExchange('made-up-code', 's'.repeat(32)), status(400));
});

test('deleting an account removes its records', async () => {
  const email = `gone${Date.now()}@example.test`;
  token = (await laptop.register({ email, password: 'test-password-1', name: 'Dr Gone', code: env.REGISTRATION_CODE })).token;
  const p = await laptop.createPatient({ name: 'P' });
  const s = await laptop.createSession(p.id);
  await laptop.recording(s.id, 'start', true);
  await laptop.uploadChunk(s.id, chunk('chunk-del-01'));
  await laptop.createPrescription(s.id);
  await sleep(500);
  await laptop.deleteAccount();
  await assert.rejects(laptop.me(), status(401));
  await assert.rejects(laptop.login(email, 'test-password-1'), status(401));
});

test('the free engine transcribes without calling Gemini for summaries', async () => {
  token = (await laptop.register({ email: `free${Date.now()}@example.test`, password: 'test-password-1', name: 'Dr Free', code: env.REGISTRATION_CODE })).token;
  const s = await laptop.createSession((await laptop.createPatient({ name: 'P' })).id);
  await laptop.recording(s.id, 'start', true);
  await laptop.uploadChunk(s.id, chunk('chunk-free-01'));
  const done = await until(async () => { const v = await laptop.session(s.id); return v.chunks[0]?.status === 'DONE' && v; });
  assert.match(done.chunks[0].text, /FAKE LOCAL/);
  await sleep(300);
  assert.deepEqual((await laptop.session(s.id)).summary, {});
  const rx = await laptop.createPrescription(s.id);
  const form = new FormData();
  form.append('audio', new Blob([new Uint8Array(100)], { type: 'audio/webm' }), 'a');
  const p = await laptop.voice(rx.id, form);
  assert.equal(p.engine, 'local');
  assert.deepEqual(p.medications, []);
});

test('a transcript made on the phone is kept in free mode and ignored for Gemini', async () => {
  token = (await laptop.register({ email: `phone${Date.now()}@example.test`, password: 'test-password-1', name: 'Dr Phone', code: env.REGISTRATION_CODE })).token;
  const s = await laptop.createSession((await laptop.createPatient({ name: 'P' })).id);
  await laptop.recording(s.id, 'start', true);
  const send = (id, seq) => { const f = chunk(id); f.set('seq', String(seq)); f.set('text', 'phone words'); return laptop.uploadChunk(s.id, f); };
  await send('chunk-phone-01', 1);
  assert.equal((await laptop.session(s.id)).chunks[0].text, 'phone words');
  await laptop.updateMe({ engine: 'gemini' });
  await send('chunk-phone-02', 2);
  const v = await until(async () => { const x = await laptop.session(s.id); return x.chunks[1]?.status === 'DONE' && x; });
  assert.match(v.chunks[1].text, /FAKE TRANSCRIPT/);
});

const ask = (event, data) => socket2.timeout(3000).emitWithAck(event, data);
let socket2;
const quiet = Buffer.alloc(3200);

test('live words fill fields as they are spoken, and are not transcribed again', async () => {
  token = (await laptop.register({ email: `live${Date.now()}@example.test`, password: 'test-password-1', name: 'Dr Live', code: env.REGISTRATION_CODE })).token;
  socket2 = io(base, { auth: { token }, transports: ['websocket'] });
  const texts = [];
  socket2.on('stt.text', (e) => texts.push(e));
  await until(async () => (await ask('stt.start', { id: 'warm' })).ok);
  await ask('stt.cut', { id: 'warm', end: true });
  const s = await laptop.createSession((await laptop.createPatient({ name: 'P' })).id);
  assert.equal((await ask('stt.start', { id: 'a', sessionId: s.id })).ok, false); // no consent yet
  assert.equal((await ask('stt.start', { id: 'a', sessionId: session.id })).ok, false); // another doctor's visit
  await laptop.recording(s.id, 'start', true);
  assert.equal((await ask('stt.start', { id: 'a', sessionId: s.id })).ok, true);
  socket2.emit('stt.audio', { id: 'a', pcm: quiet });
  await until(() => texts.some((t) => t.id === 'a' && t.text));
  const v = await until(async () => { const v = await laptop.session(s.id); return v.summary.plan && v; });
  assert.equal(v.summary.chiefComplaint.value, 'Fever for 3 days');
  assert.equal(v.summary.chiefComplaint.uncertain, true);
  assert.equal(v.summary.plan.value, 'Tests: CBC');
  assert.equal(v.chunks.length, 0); // nothing uploaded yet
  // The doctor's text is kept, and what was already there is not offered again.
  await laptop.editSummary(s.id, 'chiefComplaint', 'Mine', v.summary.chiefComplaint.rev);
  const cut = await ask('stt.cut', { id: 'a', end: true });
  const f = chunk('chunk-live-01');
  f.set('text', cut.text);
  await laptop.uploadChunk(s.id, f);
  const w = await until(async () => { const w = await laptop.session(s.id); return w.chunks[0]?.status === 'DONE' && w; });
  assert.equal(w.chunks[0].text, cut.text);
  const more = chunk('chunk-live-02');
  more.set('text', 'মাথা ব্যথা আছে');
  more.set('seq', '1');
  await laptop.uploadChunk(s.id, more);
  const x = await until(async () => { const x = await laptop.session(s.id); return x.summary.chiefComplaint.suggestion && x; });
  assert.equal(x.summary.chiefComplaint.value, 'Mine'); // the doctor's words stay
  assert.equal(x.summary.chiefComplaint.suggestion, 'Headache'); // only what is new, not the fever again
  const put = await laptop.editSummary(s.id, 'chiefComplaint', 'Mine\nHeadache', x.summary.chiefComplaint.rev, 'Mine', true);
  assert.equal(put.summary.chiefComplaint.suggestion, undefined);
  // Speech changed a field while the doctor was typing in it: nothing is refused or lost.
  const plan = put.summary.plan;
  const typed = await laptop.editSummary(s.id, 'plan', 'My plan', plan.rev - 1, 'Tests');
  assert.equal(typed.summary.plan.value, 'My plan');
  assert.equal(typed.summary.plan.suggestion, 'Tests: CBC');
  await assert.rejects(laptop.editSummary(s.id, 'plan', 'other device', plan.rev, 'Tests: CBC'), status(409));
  assert.equal((await ask('stt.cut', { id: 'a', end: true })).ok, false);
  await laptop.updateMe({ engine: 'gemini' });
  assert.equal((await ask('stt.start', { id: 'b' })).ok, false);
  await laptop.updateMe({ engine: 'local' });
  socket2.close();
});

test('with Gemini, live words fill fields first and the recording corrects them', async () => {
  token = (await laptop.register({ email: `follow${Date.now()}@example.test`, password: 'test-password-1', name: 'Dr Follow', code: env.REGISTRATION_CODE })).token;
  await laptop.updateMe({ engine: 'gemini' });
  const s = await laptop.createSession((await laptop.createPatient({ name: 'P' })).id);
  await laptop.recording(s.id, 'start', true);
  const live = io(base, { auth: { token }, transports: ['websocket'] });
  ears.push(live);
  const say = (event, data) => live.timeout(3000).emitWithAck(event, data).catch(() => ({}));
  await until(async () => (await say('stt.start', { id: 'g', sessionId: s.id })).ok);
  live.emit('stt.audio', { id: 'g', pcm: quiet });
  const v = await until(async () => { const v = await laptop.session(s.id); return v.summary.presentIllness && v; });
  assert.match(v.summary.presentIllness.value, /no vomiting/);
  assert.equal(v.chunks.length, 0); // before anything was uploaded
  assert.equal(v.prescriptions[0].content.investigations, 'Wrongly heard test');
  const cut = await say('stt.cut', { id: 'g', end: true });
  const f = chunk('chunk-follow-1');
  f.set('text', cut.text);
  await laptop.uploadChunk(s.id, f);
  const w = await until(async () => { const w = await laptop.session(s.id); return w.prescriptions[0].content.investigations === 'CBC' && w; });
  assert.match(w.chunks[0].text, /FAKE TRANSCRIPT/); // Gemini's own words replace the live ones
  assert.equal(w.prescriptions[0].content.chiefComplaints, 'Fever for 3 days');
  assert.deepEqual(w.prescriptions[0].heard.unsure, []);
  live.close();
  await laptop.updateMe({ engine: 'local' });
});

test('a wrong live entry is taken back only while the doctor has left it alone', () => {
  const med = { ...shared.emptyMedication(), brand: 'Napa' };
  const said = { items: { chiefComplaints: ['Fever'], investigations: ['CBG', 'ECG'] }, medicines: [{ spoken: 'Napa', row: med }] };
  const a = shared.fillContent(shared.emptyContent(), {}, said.items);
  const b = shared.fillMedicines(a.content, a.heard, said.medicines);
  const heard = shared.markUnsure({}, b.heard);
  const content = { ...b.content, investigations: 'CBG\nECG of the heart' }; // the doctor rewrote ECG
  const checked = { items: { chiefComplaints: ['Fever for 3 days'], investigations: ['CBC'] }, medicines: [] };
  const c = shared.correct(content, heard, checked, true);
  assert.equal(c.content.investigations, 'ECG of the heart');
  assert.equal(c.content.chiefComplaints, 'Fever'); // confirmed; filling then completes it
  assert.deepEqual(c.content.medications, []);
  assert.equal(shared.correct({ ...content, medications: [{ ...med, dose: '1' }] }, heard, checked, true).content.medications.length, 1);
  assert.equal(shared.fillContent(c.content, c.heard, checked.items).content.chiefComplaints, 'Fever for 3 days');
  assert.equal(shared.newParts('Fever, cough. Vomiting since morning.', 'fever', 'Cough'), 'Vomiting since morning.');
  const look = () => 'Brand';
  assert.deepEqual(shared.understand('বাসা মিরপুর পাঁচশো ওষুধ পাঁচশো খাবেন তিনবার', look).medicines, []);
});

test('speaking into one field returns words and keeps no audio', async () => {
  const before = await laptop.stats();
  assert.match((await laptop.dictate(audio())).text, /FAKE LOCAL/);
  assert.deepEqual(await laptop.stats(), before);
});

test('templates and often-used medicines belong to one doctor', async () => {
  const med = { ...shared.emptyMedication(), brand: 'Sample Para', strength: '500 mg', form: 'Tablet', frequency: '1+0+1', duration: '5 days' };
  await laptop.saveTemplate('Cold', { ...shared.emptyContent(), medications: [med] });
  await laptop.saveTemplate('Cold', { ...shared.emptyContent(), medications: [med], investigations: 'CBC' });
  const [t, ...more] = await laptop.templates();
  assert.equal(more.length, 0);
  assert.equal(t.content.investigations, 'CBC');
  const s = await laptop.createSession((await laptop.createPatient({ name: 'P' })).id);
  let r = await laptop.createPrescription(s.id);
  r = await laptop.savePrescription(r.id, t.content, r.revision);
  assert.equal((await laptop.finalize(r.id, r.revision)).status, 'FINALIZED'); // 1+0+1 needs no separate dose
  assert.deepEqual((await laptop.quick()).medicines.map((m) => [m.brand, m.count]), [['Sample Para', 1]]);
  const mine = token;
  token = (await laptop.register({ email: `other${Date.now()}@example.test`, password: 'test-password-1', name: 'Dr Other', code: env.REGISTRATION_CODE })).token;
  assert.deepEqual([await laptop.templates(), (await laptop.quick()).medicines], [[], []]);
  await assert.rejects(laptop.deleteTemplate(t.id), status(404));
  token = mine;
  assert.ok((await laptop.medicines('স্যাম্পল প্যারা')).some((m) => m.brand === 'Sample Para')); // spoken name
  await laptop.deleteTemplate(t.id);
  await laptop.deleteAccount();
});

test('Bangla speech becomes the right fields', () => {
  const u = shared.understand;
  assert.deepEqual(u('একটি ইকোকার ডিও গ্রাম করাবেন আরেকটা হচ্ছে আরবিএস করাবেন').tests, ['Echocardiogram', 'RBS']);
  assert.deepEqual(u('তিন দিন ধরে জ্বর আর কাশি বমি নেই').complaints, ['Fever for 3 days', 'Cough for 3 days']);
  assert.deepEqual(u('আপনার ডায়াবেটিস আছে না নেই').history, []);
  assert.deepEqual(u('প্রেসার একশ বিশ আশি ওজন ষাট কেজি').vitals, ['BP: 120/80 mmHg', 'Weight: 60 kg']);
  assert.equal(u('সাত দিন পর আবার আসবেন').followUp, 'After 7 days');
  assert.deepEqual(u('আমার বয়স হচ্ছে ত্রিশ').patient.age, 30);
  assert.equal(shared.tidySpoken('এক শূন্য এক', 'frequency'), '1+0+1');
  assert.equal(shared.tidySpoken('সকালে আর রাতে', 'frequency'), '1+0+1');
  for (const kind of ['number', 'frequency', 'duration', 'vital', 'phone', 'gender']) assert.equal(shared.tidySpoken('রিক শোনো ইকু', kind), '', kind); // never guesses a dose
  const m = { brand: 'X', dose: '', frequency: '1+0+1', duration: '5 days' };
  assert.deepEqual(shared.missingParts(m), []);
  assert.deepEqual(shared.missingParts({ ...m, frequency: 'daily' }), ['dose']);
  let v = shared.setVital('Chest clear', 'BP', 'mmHg', '120/80');
  assert.equal(v, 'BP: 120/80 mmHg\nChest clear');
  assert.equal(shared.getVital(v, 'BP', 'mmHg'), '120/80');
  assert.equal(shared.setVital(v, 'BP', 'mmHg', ''), 'Chest clear');
});

/* Printing, history and sending */

/** Just enough SMTP to accept a login (password "right") and keep the mail. */
const mails = [];
const smtp = createTcp((sock) => {
  let data = null;
  const say = (l) => sock.write(`${l}\r\n`);
  say('220 test');
  let buffer = '';
  sock.on('error', () => {});
  sock.on('data', (d) => {
    buffer += d;
    let at;
    while ((at = buffer.indexOf('\r\n')) >= 0) {
      const line = buffer.slice(0, at);
      buffer = buffer.slice(at + 2);
      if (data !== null) { if (line === '.') { mails.push(data); data = null; say('250 ok'); } else data += `${line}\n`; continue; }
      if (/^EHLO/i.test(line)) sock.write('250-test\r\n250 AUTH PLAIN\r\n');
      else if (/^AUTH PLAIN/i.test(line)) say(Buffer.from(line.slice(11), 'base64').toString().endsWith('\0right') ? '235 ok' : '535 no');
      else if (/^DATA/i.test(line)) { data = ''; say('354 go'); }
      else say('250 ok');
    }
  });
});
const calls = [];
const meta = createServer((req, res) => {
  const parts = [];
  req.on('data', (d) => parts.push(d)).on('end', () => {
    calls.push({ path: req.url, auth: req.headers.authorization, body: Buffer.concat(parts) });
    res.setHeader('content-type', 'application/json');
    if (req.headers.authorization !== 'Bearer good-token') { res.statusCode = 401; return res.end('{"error":{"message":"Invalid token","code":190}}'); }
    res.end('{"id":"media-1"}');
  });
});
before(() => Promise.all([new Promise((r) => smtp.listen(P * 10 + 2, '127.0.0.1', r)), new Promise((r) => meta.listen(P * 10 + 3, '127.0.0.1', r))]));
after(() => { smtp.close(); meta.close(); meta.closeAllConnections(); });

const pages = (pdf) => (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length;
const bytes = async (blob) => Buffer.from(await blob.arrayBuffer());
let sent, doctorId;

test('a finalized prescription is archived and prints with the saved layout', async () => {
  const reg = await laptop.register({ email: `print${Date.now()}@example.test`, password: 'test-password-1', name: 'Dr Print', code: env.REGISTRATION_CODE });
  token = reg.token;
  doctorId = reg.doctor.id;
  const p = await laptop.createPatient({ name: 'Rahima <b>', phone: '01712345678', email: 'rahima@example.test', age: 40 });
  await assert.rejects(laptop.createPatient({ name: 'X', email: 'nope' }), status(400));
  const s = await laptop.createSession(p.id);
  let d = await laptop.createPrescription(s.id);
  await assert.rejects(laptop.pdf(d.id, 'patient'), status(404)); // drafts have no PDF
  const med = { brand: 'Sample Para', generic: '', strength: '500 mg', form: 'Tablet', dose: '1', frequency: 'খাবার পরে', duration: '5 days', instructions: '' };
  d = await laptop.savePrescription(d.id, { ...d.content, investigations: 'CBC', medications: Array.from({ length: 30 }, () => med) }, d.revision);
  sent = await laptop.finalize(d.id, d.revision);

  const dir = `${env.UPLOAD_DIR}/prescriptions/${doctorId}/${sent.id}`;
  const files = await until(() => existsSync(dir) && readdirSync(dir).filter((f) => !f.endsWith('.tmp')).length === 2 && readdirSync(dir));
  for (const f of files) assert.equal(readFileSync(`${dir}/${f}`).subarray(0, 4).toString(), 'DPE1');

  const full = await bytes(await laptop.pdf(sent.id, 'patient'));
  assert.equal(full.subarray(0, 5).toString(), '%PDF-');
  assert.ok(pages(full) >= 2);
  const layout = shared.defaultLayout('pad', 'A5');
  await assert.rejects(laptop.savePrintLayout({ ...layout, testsWidth: 100 }), status(400)); // areas overlap
  await laptop.savePrintLayout({ ...layout, show: { ...layout.show, name: false } });
  assert.equal((await phone.printLayout()).show.name, false); // one setup for every device
  const own = await bytes(await phone.pdf(sent.id, 'print'));
  assert.match(own.toString('latin1'), /MediaBox\s*\[0 0 4(19|20)/);
  assert.ok(pages(own) > pages(full)); // smaller paper, more pages
  assert.ok(pages(await bytes(await laptop.testPage())) >= 2);
});

test('excluded details stay off the print but on the patient copy', () => {
  const l = shared.defaultLayout('pad');
  const show = Object.fromEntries(Object.keys(l.show).map((k) => [k, false]));
  const html = shared.prescriptionHtml(sent, { ...l, show });
  assert.doesNotMatch(html, /Rahima|Age:|Date:|Signature|Ref:|Dr Print/);
  assert.match(html, /CBC/);
  assert.match(shared.prescriptionHtml(sent), /Dr Print[\s\S]*Rahima &lt;b&gt;/);
});

test('email needs a working account and carries the full PDF', async () => {
  await assert.rejects(laptop.send(sent.id, 'email', 'rahima@example.test'), status(400)); // not set up
  const s = await laptop.delivery();
  const email = { mode: 'smtp', host: '127.0.0.1', port: P * 10 + 2, user: 'dr@example.test', from: '' };
  const { hasToken, ...whatsapp } = s.whatsapp;
  await assert.rejects(laptop.saveDelivery({ email, whatsapp }), status(400)); // no password
  await laptop.saveDelivery({ email: { ...email, password: 'wrong' }, whatsapp });
  await assert.rejects(laptop.checkDelivery('email'), /refused the login/);
  await assert.rejects(laptop.send(sent.id, 'email', 'rahima@example.test'), status(502));
  const saved = await laptop.saveDelivery({ email: { ...email, password: 'right' }, whatsapp });
  assert.equal(saved.email.hasPassword, true);
  assert.doesNotMatch(JSON.stringify([saved, await laptop.me()]), /right|secret/);
  await laptop.checkDelivery('email');
  await assert.rejects(laptop.send(sent.id, 'email', 'not-an-address'), status(400));
  assert.equal((await laptop.send(sent.id, 'email', 'rahima@example.test')).delivery.status, 'SENT');
  assert.equal(mails.length, 1);
  assert.match(mails[0], /application\/pdf[\s\S]*JVBERi/);
  // A saved password is not reused for a different server.
  await assert.rejects(laptop.saveDelivery({ email: { ...email, host: 'localhost' }, whatsapp }), status(400));
});

test('WhatsApp sends a private link, or a document through the business account', async () => {
  await assert.rejects(laptop.send(sent.id, 'whatsapp', '123'), status(400));
  const { delivery, openUrl } = await laptop.send(sent.id, 'whatsapp', '01712-345678');
  assert.equal(delivery.status, 'LINK');
  assert.match(openUrl, /^https:\/\/wa\.me\/8801712345678\?text=/);
  const link = decodeURIComponent(openUrl).match(/http\S+\/p\/\S+/)[0];
  const res = await fetch(link);
  assert.equal(res.headers.get('content-type'), 'application/pdf');
  assert.equal((await fetch(`${link}x`)).status, 404);
  await until(() => log.includes('GET /p/***'));
  assert.ok(!log.includes(link.split('/p/')[1]));

  const { hasPassword, ...email } = (await laptop.delivery()).email;
  const whatsapp = { mode: 'cloud', phoneNumberId: '555', template: 'prescription', language: 'en' };
  await laptop.saveDelivery({ email, whatsapp: { ...whatsapp, token: 'bad-token' } });
  await assert.rejects(laptop.send(sent.id, 'whatsapp', '01712345678'), /Invalid token/);
  await laptop.saveDelivery({ email, whatsapp: { ...whatsapp, token: 'good-token' } });
  await laptop.checkDelivery('whatsapp');
  assert.equal((await laptop.send(sent.id, 'whatsapp', '+447700900123')).delivery.status, 'SENT');
  assert.ok(calls.at(-2).path === '/v1/555/media' && calls.at(-2).body.includes('%PDF-'));
  const body = JSON.parse(calls.at(-1).body);
  assert.equal(body.to, '447700900123');
  assert.equal(body.template.components[0].parameters[0].document.id, 'media-1');
});

test('history lists, searches and stays private', async () => {
  const [item, ...rest] = await phone.prescriptions('rahima');
  assert.equal(rest.length, 0);
  assert.equal(item.superseded, false);
  assert.deepEqual(item.deliveries.map((d) => d.status), ['SENT', 'FAILED', 'LINK', 'SENT', 'FAILED']);
  assert.deepEqual(await phone.prescriptions('nobody'), []);
  assert.deepEqual(await phone.prescriptions('', item.id), []); // no older page
  let v2 = await laptop.createPrescription(sent.sessionId);
  v2 = await laptop.finalize(v2.id, v2.revision);
  assert.deepEqual((await phone.prescriptions()).map((x) => [x.version, x.superseded]), [[2, false], [1, true]]);

  const mine = token;
  token = (await laptop.register({ email: `nosy${Date.now()}@example.test`, password: 'test-password-1', name: 'Dr Nosy', code: env.REGISTRATION_CODE })).token;
  assert.deepEqual(await laptop.prescriptions(), []);
  await assert.rejects(laptop.pdf(sent.id, 'patient'), status(404));
  await assert.rejects(laptop.send(sent.id, 'email', 'a@example.test'), status(404));
  await assert.rejects(laptop.prescriptions('', sent.id), status(404));
  token = mine;
  await laptop.deleteAccount();
  assert.equal(existsSync(`${env.UPLOAD_DIR}/prescriptions/${doctorId}`), false);
});

/* Doctor's voice, reading a photo, routing, appointments, Google */

const join = async (name) => { const r = await laptop.register({ email: `${name}${Date.now()}${Math.random()}@example.test`, password: 'test-password-1', name: `Dr ${name}`, code: env.REGISTRATION_CODE }); token = r.token; return r; };
const items = (o) => o;

test('speech fills a draft without undoing the doctor', () => {
  const { fillContent, emptyContent } = shared;
  let r = fillContent(emptyContent(), {}, items({ chiefComplaints: ['Fever'], examination: ['BP: 120/80 mmHg'], investigations: ['CBC'], followUp: ['After 7 days'] }));
  assert.equal(r.content.chiefComplaints, 'Fever');
  r = fillContent(r.content, r.heard, items({ chiefComplaints: ['Fever for 3 days'], examination: ['BP: 130/90 mmHg'] }));
  assert.equal(r.content.chiefComplaints, 'Fever for 3 days'); // fuller, not twice
  assert.equal(r.content.examination, 'BP: 130/90 mmHg');
  const own = { ...r.content, investigations: '', examination: 'BP: 110/70 mmHg', followUp: 'After 1 month' };
  r = fillContent(own, r.heard, items({ investigations: ['CBC', 'ECG'], examination: ['BP: 140/90 mmHg'], followUp: ['After 14 days'] }));
  assert.equal(r.content.investigations, 'ECG'); // the removed test stays out
  assert.equal(r.content.examination, 'BP: 110/70 mmHg'); // the doctor's reading stays
  assert.equal(r.content.followUp, 'After 1 month');
  assert.equal(fillContent(r.content, r.heard, items({ investigations: ['CBC', 'ECG'] })).changed, false);
});

test('changes from two places are joined, and real conflicts are left to the doctor', () => {
  const c = shared.emptyContent();
  const base = { ...c, investigations: 'CBC\nECG' };
  const mine = { ...base, investigations: 'CBC\nECG\nRBS', diagnosis: 'Flu' };
  assert.deepEqual(shared.mergeContent(base, mine, { ...base, investigations: 'ECG\nCRP', advice: 'Rest' }), { ...c, investigations: 'ECG\nRBS\nCRP', diagnosis: 'Flu', advice: 'Rest' });
  assert.equal(shared.mergeContent(base, mine, { ...base, diagnosis: 'Cold' }), null);
  const med = { ...shared.emptyMedication(), brand: 'X' };
  const with_ = (...medications) => ({ ...base, medications });
  const napa = { ...med, brand: 'Napa', strength: '500' }, seclo = { ...med, brand: 'Seclo' };
  assert.deepEqual(shared.mergeContent(base, with_(napa), with_(seclo)).medications, [napa, seclo]); // each side added one
  assert.deepEqual(shared.mergeContent(with_(napa), with_({ ...napa, dose: '1' }), with_({ ...napa, duration: '5 days' }, seclo)).medications, [{ ...napa, dose: '1', duration: '5 days' }, seclo]);
  assert.equal(shared.mergeContent(with_(napa), with_({ ...napa, dose: '1' }), with_({ ...napa, dose: '2' })), null);
  assert.deepEqual(shared.mergeContent(with_(napa), with_(), with_(napa, seclo)).medications, [seclo]); // a removed one stays removed
  assert.equal(shared.mergeContent(with_(napa), with_(), with_({ ...napa, dose: '1' })), null);
  assert.deepEqual(shared.mergeContent(base, mine, { ...base, medications: [med] }).medications, [med]);
});

test('a test the patient mentions is not ordered', () => {
  const u = shared.understand('Doctor: একটা ইসিজি করাবেন\nPatient: তিন দিন ধরে জ্বর আগে সিবিসি করাইছি');
  assert.deepEqual(u.tests, ['ECG']);
  assert.deepEqual(u.complaints, ['Fever for 3 days']);
  assert.deepEqual(shared.speakerOf('Patient: hello'), { speaker: 'Patient', text: 'hello' });
});

test('ordinary speech is understood: complaints, medicines, patient and a short summary', () => {
  const u = shared.understand('আপনার নাম কি আমার নাম রহিমা বেগম বয়স কত পঁয়তাল্লিশ বছর চার দিন ধরে শরীরটা খুব গরম থাকে কাশিও আছে বমি আছে না বমি নাই একটা সিবিসি করাবেন আর নাপা পাঁচশো দিনে তিনবার খাবেন ভরা পেটে পাঁচ দিন সাত দিন পরে আবার আসবেন');
  assert.deepEqual(u.complaints, ['Fever for 4 days', 'Cough']); // the denied vomiting is left out
  assert.deepEqual(u.medicines, [{ spoken: 'Napa', strength: '500', dose: '', frequency: '3 times daily', duration: '5 days', instructions: 'After meal' }]);
  assert.deepEqual([u.patient.name, u.patient.age, u.patient.gender, u.followUp, u.tests], ['রহিমা বেগম', 45, 'Female', 'After 7 days', ['CBC']]);
  assert.equal(u.gist, '45-year-old female with fever for 4 days and cough.');
  assert.equal(u.possible[0].name, 'Viral fever');
  // Numbers said one after another are not run together.
  const med = (t) => shared.understand(t).medicines.map((m) => [m.spoken, m.strength, m.frequency, m.duration].join('|'));
  assert.deepEqual(med('ট্যাবলেট ফিলমেট চারশো এক শূন্য এক পাঁচ দিন খাবেন'), ['Filmet|400|1+0+1|5 days']);
  assert.deepEqual(med('নাপা পাঁচশো দশ দিন দিনে দুইবার খাবেন'), ['Napa|500|2 times daily|10 days']);
  assert.deepEqual(med('অ্যামক্সিসিলিন দুইশো পঞ্চাশ আট ঘন্টা পর পর খাবেন'), ['Amoxicillin|250|Every 8 hours|']);
  // Already taken, or told not to take.
  const own = shared.understand('সেকলো খাইছি কমে নাই নাপা খাবেন না');
  assert.deepEqual([own.medicines, own.taking], [[], ['Seclo']]);
  assert.deepEqual(shared.understand('হ্যালো শোনা যায় ঠিক আছে বাবার নাম কি পাশের বাসা').patient.name, '');
});

test('heard patient details never replace what the doctor wrote', () => {
  const blank = { name: '', age: null, gender: '', phone: '', weightKg: null }, h = { ...blank, name: 'Rahim', age: 40 };
  let r = shared.fillPatient(blank, {}, h);
  assert.deepEqual([r.form.name, r.form.age], ['Rahim', 40]);
  r = shared.fillPatient({ ...r.form, name: 'Abdur Rahim', age: null }, r.auto, { ...h, name: 'Karim', age: 41, phone: '01711234567' });
  assert.deepEqual([r.form.name, r.form.age, r.form.phone], ['Abdur Rahim', null, '01711234567']);
  assert.equal(shared.fillPatient({ ...blank, name: 'Typed' }, {}, { ...blank, name: 'Heard' }), null);
});

test('a heard medicine is completed, not repeated, and left alone once edited', () => {
  const say = (o) => { const m = { spoken: 'Napa', strength: '', dose: '', frequency: '', duration: '', instructions: '', ...o }; const { spoken, ...d } = m; return [{ ...m, row: { ...shared.emptyMedication(), brand: spoken, ...d } }]; };
  let r = shared.fillMedicines(shared.emptyContent(), {}, say({ strength: '500' }));
  r = shared.fillMedicines(r.content, r.heard, say({ spoken: 'নাপা', frequency: '1+0+1' }));
  assert.deepEqual(r.content.medications.map((m) => [m.brand, m.strength, m.frequency]), [['Napa', '500', '1+0+1']]);
  const own = { ...r.content, medications: [{ ...r.content.medications[0], dose: '1 tablet' }] };
  assert.deepEqual(shared.fillMedicines(own, r.heard, say({ duration: '5 days' })).content.medications, own.medications);
  assert.deepEqual(shared.fillMedicines({ ...own, medications: [] }, r.heard, say({ duration: '7 days' })).content.medications, []);
});

test('what is said goes to the summary, the tests and the draft, and stays editable', async () => {
  await join('Route');
  await laptop.updateMe({ engine: 'gemini' });
  const s = await laptop.createSession();
  await laptop.recording(s.id, 'start', true);
  await laptop.uploadChunk(s.id, chunk('chunk-route-01'));
  let v = await until(async () => { const v = await laptop.session(s.id); return v.prescriptions[0]?.content.investigations && v.summary.chiefComplaint && v; });
  const d = v.prescriptions[0];
  assert.equal(d.content.chiefComplaints, 'Fever for 3 days');
  assert.equal(d.content.investigations, 'CBC');
  assert.deepEqual(d.content.medications.map((m) => [m.brand, m.strength, m.dose, m.frequency, m.duration]), [['Sample Para', '500 mg', '', '3 times daily', '5 days']]); // an unsaid dose stays empty
  assert.ok(shared.isHeardMedicine(d.heard, d.content.medications[0]));
  assert.equal(d.content.diagnosis, ''); // a possible diagnosis is only offered
  assert.deepEqual([d.heard.possible[0].name, d.heard.patient.age, d.heard.gist], ['Viral fever', 45, 'Patient with fever for 3 days.']);
  assert.equal(d.heard.medicines[0].spoken, 'Sample Para');
  assert.equal((await laptop.createPrescription(s.id)).id, d.id);
  // The doctor removes the test; hearing it again does not bring it back.
  await laptop.savePrescription(d.id, { ...d.content, medications: [], investigations: '', advice: 'Rest' }, d.revision);
  await laptop.uploadChunk(s.id, chunk('chunk-route-02'));
  await laptop.recording(s.id, 'stop');
  await sleep(3800);
  v = await laptop.session(s.id);
  assert.equal(v.prescriptions[0].content.investigations, '');
  assert.deepEqual(v.prescriptions[0].content.medications, []);
  await assert.rejects(laptop.finalize(d.id, v.prescriptions[0].revision), /patient/);
  // Who said a line can be corrected.
  const c = v.chunks[0];
  await assert.rejects(laptop.setSpeaker(s.id, c.id, 0, 'other words', 'Doctor'), status(409));
  const w = await laptop.setSpeaker(s.id, c.id, 0, c.text.split('\n')[0], 'Doctor');
  assert.match(w.chunks.find((x) => x.id === c.id).text, /^Doctor: /);
});

test('the wrong patient can be changed until something is written', async () => {
  const [a, b] = [await laptop.createPatient({ name: 'A' }), await laptop.createPatient({ name: 'B' })];
  const s = await laptop.createSession(a.id);
  let d = await laptop.createPrescription(s.id);
  assert.equal((await laptop.setPatient(s.id, b.id)).patient.name, 'B');
  d = await laptop.savePrescription(d.id, { ...d.content, advice: 'Rest' }, d.revision);
  await assert.rejects(laptop.setPatient(s.id, a.id), status(409));
  await laptop.finalize(d.id, d.revision);
  assert.ok((await laptop.session(s.id)).summaryApprovedAt);
});

test("a doctor's voice is added to, removed, and kept without the recording", async () => {
  const { doctor } = await join('Voice');
  assert.deepEqual(await laptop.voiceStatus(), { installed: true, samples: 0, updatedAt: null });
  assert.equal((await laptop.addVoice(audio())).samples, 1);
  assert.equal((await laptop.addVoice(audio())).samples, 2);
  assert.equal(existsSync(`${env.UPLOAD_DIR}/${doctor.id}`), false);
  assert.equal((await laptop.deleteVoice()).samples, 0);
  await laptop.addVoice(audio());
  await laptop.deleteAccount(); // must not be blocked by the voice
});

const photo = (bytes) => { const f = new FormData(); f.append('photo', new Blob([bytes], { type: 'image/png' }), 'p.png'); return f; };
const png = execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=white:s=64x64:d=1', '-frames:v', '1', '-f', 'image2', '-c:v', 'png', 'pipe:1']);

test('a photo of a prescription is only a proposal', async () => {
  await join('Photo');
  const s = await laptop.createSession();
  await assert.rejects(laptop.readPrescription(s.id, photo(Buffer.from('not a photo'))), status(400));
  await assert.rejects(laptop.readPrescription(session.id, photo(png)), status(404));
  const r = await laptop.readPrescription(s.id, photo(png));
  assert.equal(r.readBy, 'device');
  assert.equal(r.investigations, 'CBC');
  assert.equal(r.examination, 'RBS 8.0'); // an old result is not a new order
  assert.equal(r.followUp, 'After 7 days');
  const [m] = r.medications;
  assert.deepEqual([m.brand, m.strength, m.frequency, m.duration], ['Sample Para', '500 mg', '1+0+1', '5 days']);
  assert.equal(m.candidates[0].strength, '500 mg');
  assert.deepEqual(shared.initialChoices({ medications: [{ ...m, sure: false, candidates: m.candidates.slice(0, 1) }] }), [-2]);
  assert.equal((await laptop.session(s.id)).prescriptions.length, 0);
  await laptop.updateMe({ engine: 'gemini' });
  assert.equal((await laptop.readPrescription(s.id, photo(png))).readBy, 'cloud');
});

test('an assistant books, and sees nothing else', async () => {
  const { doctor } = await join('Desk');
  const mine = token;
  const mobile = someMobile();
  const home = (await laptop.chambers()).items[0];
  const chamberIds = [home.id];
  await assert.rejects(laptop.addAssistant({ mobile: '12345', password: 'desk-password', chamberIds }), /01XXXXXXXXX/);
  await assert.rejects(laptop.addAssistant({ mobile, password: 'desk-password', chamberIds: [] }), status(400));
  const helper = await laptop.addAssistant({ mobile: `+88${mobile}`, password: 'desk-password', chamberIds });
  assert.deepEqual([helper.mobile, helper.chamberIds], [mobile, chamberIds]);
  await assert.rejects(laptop.assistantLogin(mobile, 'wrong-password'), status(401));
  const desk = (await laptop.assistantLogin(mobile, 'desk-password')).token;
  assert.equal(shared.tokenRole(desk), 'assistant');
  assert.equal(shared.tokenRole(mine), 'doctor');
  const today = shared.bdDay();
  await laptop.editChamber(home.id, { schedule: { start: '17:00', minutes: 10, limit: 2, weekdays: [0, 1, 2, 3, 4, 5, 6], closed: [shared.bdDay(1)] } });

  token = desk;
  const who1 = await laptop.deskMe();
  assert.deepEqual([who1.role, who1.mobile, who1.doctorName, who1.items.map((x) => x.id)], ['assistant', mobile, 'Dr Desk', chamberIds]);
  for (const [n, job] of Object.entries({ me: () => laptop.me(), sessions: () => laptop.sessions(), patients: () => laptop.patients(), history: () => laptop.prescriptions(), session: () => laptop.createSession(), assistants: () => laptop.assistants(), chambers: () => laptop.chambers(), hours: () => laptop.editChamber(home.id, { schedule: shared.defaultSchedule() }), choose: () => laptop.chooseChamber(home.id), voice: () => laptop.voiceStatus(), medicines: () => laptop.medicines('sample'), erase: () => laptop.deleteAccount() })) await assert.rejects(job(), status(401), n);
  const line = io(base, { auth: { token: desk }, transports: ['websocket'] });
  ears.push(line);
  const got = [];
  line.onAny((name) => got.push(name));
  await new Promise((r) => line.on('connect', r));
  await until(async () => { await sleep(50); return line.connected; });
  assert.equal((await line.timeout(3000).emitWithAck('stt.start', { id: 'x' })).ok, false);

  const who = { name: 'Rahim', phone: '+8801712345678', age: 40, gender: 'Male', kind: 'NEW', note: '' };
  const a = await laptop.book({ ...who, day: today });
  assert.deepEqual([a.serial, a.phone, a.bookedBy, a.status], [1, '01712345678', mobile, 'BOOKED']);
  await until(() => got.includes('desk.changed'));
  await assert.rejects(laptop.book({ ...who, day: today }), /already has serial 1/);
  await assert.rejects(laptop.book({ ...who, day: shared.bdDay(-1) }), status(400));
  await assert.rejects(laptop.book({ ...who, day: shared.bdDay(1) }), status(422)); // closed day
  assert.equal((await laptop.book({ ...who, day: shared.bdDay(1), extra: true })).serial, 1);
  const both = await Promise.all(['B', 'C'].map((name) => laptop.book({ ...who, name, day: today, extra: true })));
  assert.deepEqual(both.map((x) => x.serial).sort(), [2, 3]); // booked at the same moment
  await assert.rejects(laptop.book({ ...who, name: 'D', day: today }), /All 2 serials/);
  await laptop.editAppointment(both[1].id, { status: 'CANCELLED' });
  assert.equal((await laptop.book({ ...who, name: 'E', day: today, extra: true })).serial, 4); // a serial is never reused
  assert.equal((await laptop.knownCaller('01712-345678'))[0].name, 'E');
  await laptop.editAppointment(a.id, { status: 'ARRIVED' });
  await assert.rejects(laptop.startAppointment(a.id), status(401));

  token = mine;
  const old = await laptop.createPatient({ name: 'rahim', phone: '01712345678' });
  const [one, two] = await Promise.all([laptop.startAppointment(a.id), phone.startAppointment(a.id)]);
  assert.equal(one.sessionId, two.sessionId); // two taps, one visit
  assert.equal((await laptop.session(one.sessionId)).patient.id, old.id); // the returning patient
  const other = both[0];
  assert.notEqual((await laptop.session((await laptop.startAppointment(other.id)).sessionId)).patient.id, old.id); // same phone, other person
  const at = async (x) => (await laptop.appointments(today)).items.find((i) => i.id === x.id);
  assert.equal((await at(a)).status, 'DONE'); // the next patient was called
  assert.equal((await at(other)).status, 'IN');
  await laptop.closeSession((await at(other)).sessionId, 'CLOSED');
  assert.equal((await at(other)).status, 'DONE');

  token = desk;
  assert.equal((await laptop.appointments(today)).items[0].sessionId, null); // no way into the record
  await assert.rejects(laptop.editAppointment(a.id, { name: 'Changed' }), status(409));
  assert.ok(!got.includes('session.changed'));
  token = mine;
  await laptop.editAssistant(helper.id, { active: false });
  await until(() => !line.connected);
  line.close();
  token = desk;
  await assert.rejects(laptop.appointments(today), status(401)); // signed out at once
  await join('Stranger');
  assert.deepEqual((await laptop.appointments(today)).items, []);
  await assert.rejects(laptop.editAppointment(a.id, { status: 'DONE' }), status(404));
  await assert.rejects(laptop.deleteAssistant(helper.id), status(404));
  token = mine;
  await laptop.deleteAccount();
  void doctor;
});

test('each chamber keeps its own bookings, assistants and heading', async () => {
  await join('Chambers');
  const mine = token;
  const first = (await laptop.chambers()).items[0];
  await laptop.editChamber(first.id, { name: 'City Clinic', address: 'Road 1', phone: '0211' });
  const second = await laptop.addChamber({ name: 'Green Hospital', address: 'Road 2', phone: '', schedule: { ...shared.defaultSchedule(), weekdays: [0, 1, 2, 3, 4, 5, 6], start: '10:00' } });
  await laptop.editChamber(first.id, { schedule: { ...shared.defaultSchedule(), weekdays: [0, 1, 2, 3, 4, 5, 6] } });
  assert.equal((await laptop.chambers()).selected, first.id);

  // The choice stays, on every device, and new visits belong to it.
  assert.equal((await laptop.chooseChamber(second.id)).selected, second.id);
  assert.equal((await phone.chambers()).selected, second.id);
  const s = await phone.createSession();
  assert.equal(s.chamber.name, 'Green Hospital');
  assert.equal((await laptop.setSessionChamber(s.id, first.id)).chamber.name, 'City Clinic');
  await laptop.setSessionChamber(s.id, second.id);

  const add = async (ids) => { const mobile = someMobile(); const a = await laptop.addAssistant({ mobile, password: 'desk-password', chamberIds: ids }); return { ...a, token: (await laptop.assistantLogin(mobile, 'desk-password')).token }; };
  const one = await add([first.id]), two = await add([second.id]);
  await assert.rejects(laptop.addAssistant({ mobile: one.mobile, password: 'desk-password', chamberIds: [second.id] }), status(409));

  const today = shared.bdDay();
  const who = { phone: '01812345678', age: 30, gender: '', kind: 'NEW', note: '', day: today };
  const hear = async (t) => { const l = io(base, { auth: { token: t }, transports: ['websocket'], forceNew: true }); ears.push(l); const got = []; l.on('desk.changed', () => got.push(1)); await new Promise((r) => l.on('connect', r)); await sleep(200); return { l, got }; };
  token = one.token;
  const ear = await hear(token), other = await hear(two.token);
  const a = await laptop.book({ ...who, name: 'Asha' });
  assert.deepEqual([a.serial, a.chamberId], [1, first.id]);
  await until(() => ear.got.length);
  assert.equal(other.got.length, 0); // the other chamber hears nothing
  await assert.rejects(laptop.book({ ...who, name: 'X', chamberId: second.id }), status(404));
  await assert.rejects(laptop.appointments(today, second.id), status(404));
  await assert.rejects(laptop.bookings('upcoming', second.id), status(404));

  token = two.token;
  assert.deepEqual((await laptop.appointments(today)).items, []);
  assert.deepEqual(await laptop.knownCaller(who.phone), []);
  await assert.rejects(laptop.editAppointment(a.id, { status: 'CANCELLED' }), status(404));
  assert.equal((await laptop.book({ ...who, name: 'Bela' })).serial, 1); // its own serial numbers
  await laptop.book({ ...who, name: 'Later', day: shared.bdDay(3) });
  const next = await laptop.bookings('upcoming', second.id);
  assert.deepEqual(next.items.map((x) => x.name), ['Later']);
  assert.deepEqual((await laptop.bookings('upcoming', second.id, 'nobody')).items, []);
  assert.deepEqual((await laptop.bookings('past', second.id)).items, []);
  psql(`update "Appointment" set day='${shared.bdDay(-2)}', "updatedAt"=now() at time zone 'utc' where id='${next.items[0].id}'`);
  assert.deepEqual((await laptop.bookings('past', '', '01812')).items.map((x) => x.name), ['Later']);

  // The visit and its paper carry the chamber of the booking, not the one selected.
  token = mine;
  const { sessionId } = await laptop.startAppointment(a.id);
  assert.equal((await laptop.session(sessionId)).chamber.id, first.id);
  await assert.rejects(laptop.setSessionChamber(sessionId, second.id), status(409));
  const draft = await laptop.createPrescription(sessionId);
  const saved = await laptop.savePrescription(draft.id, { ...shared.emptyContent(), advice: 'Rest' }, draft.revision);
  const paper = await laptop.finalize(saved.id, saved.revision);
  assert.deepEqual([paper.snapshot.doctor.chamberName, paper.snapshot.doctor.chamberAddress, paper.snapshot.doctor.phone], ['City Clinic', 'Road 1', '0211']);

  // Moved to the other chamber: access changes at once, without signing out.
  await laptop.editAssistant(one.id, { chamberIds: [second.id] });
  token = one.token;
  assert.equal((await laptop.appointments(today)).items[0].name, 'Bela');
  await assert.rejects(laptop.appointments(today, first.id), status(404));

  token = mine;
  await assert.rejects(laptop.deleteChamber(second.id), /still has 1 booking/);
  await assert.rejects(laptop.deleteChamber(first.id), /still has 1 booking/); // the patient is with the doctor
  await laptop.closeSession(sessionId, 'CLOSED');
  const left = await laptop.deleteChamber(first.id);
  assert.deepEqual(left.items.map((x) => x.id), [second.id]);
  await assert.rejects(laptop.deleteChamber(second.id), status(409));
  await assert.rejects(laptop.chooseChamber(first.id), status(404));

  // A new password from the doctor, or by SMS code, signs them out everywhere.
  await laptop.editAssistant(one.id, { password: 'new-password-1' });
  await until(() => !ear.l.connected);
  token = one.token;
  await assert.rejects(laptop.deskMe(), status(401));
  await assert.rejects(laptop.assistantLogin(one.mobile, 'desk-password'), status(401));
  await laptop.assistantForgot(one.mobile);
  const code = await codeFor(one.mobile);
  await assert.rejects(laptop.assistantReset({ mobile: one.mobile, code: code === '000000' ? '111111' : '000000', password: 'new-password-2' }), status(400));
  token = (await laptop.assistantReset({ mobile: one.mobile, code, password: 'new-password-2' })).token;
  assert.equal((await laptop.deskMe()).role, 'assistant');
  assert.deepEqual(await laptop.assistantForgot(someMobile()), { ok: true }); // an unknown number looks the same
  ear.l.close(); other.l.close();

  await join('Nosy');
  await assert.rejects(laptop.addAssistant({ mobile: someMobile(), password: 'desk-password', chamberIds: [second.id] }), status(404));
  await assert.rejects(laptop.appointments(today, second.id), status(404));
  await assert.rejects(laptop.addAssistant({ mobile: one.mobile, password: 'desk-password', chamberIds: [(await laptop.chambers()).selected] }), status(409));
  token = mine;
  await laptop.deleteAccount();
});

test('chamber days and expected times', () => {
  const s = { ...shared.defaultSchedule(), closed: ['2026-12-16'] };
  assert.equal(shared.isClosed(s, '2026-12-25'), true); // Friday
  assert.equal(shared.isClosed(s, '2026-12-16'), true);
  assert.equal(shared.isClosed(s, '2026-12-24'), false);
  assert.equal(shared.expectedTime(s, 1), '5:00 pm');
  assert.equal(shared.expectedTime(s, 5), '5:40 pm');
  assert.equal(shared.bdDay(0, Date.parse('2026-12-23T18:30:00Z')), '2026-12-24'); // already tomorrow in Dhaka
  assert.equal(shared.isDay('2026-02-30'), false);
});

let sayWho, google;
before(async () => {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid: 'k', alg: 'RS256' };
  google = createServer(async (req, res) => {
    res.setHeader('content-type', 'application/json');
    if (req.url === '/certs') return res.end(JSON.stringify({ keys: [jwk] }));
    const id_token = await new SignJWT({ email: sayWho.email, email_verified: sayWho.verified ?? true, name: 'Dr Google' }).setProtectedHeader({ alg: 'RS256', kid: 'k' }).setSubject(sayWho.sub).setIssuer(`http://127.0.0.1:${P}4`).setAudience(sayWho.audience ?? 'test-client').setExpirationTime('5m').sign(privateKey);
    res.end(JSON.stringify({ id_token }));
  });
  await new Promise((r) => google.listen(P * 10 + 4, '127.0.0.1', r));
});
after(() => { google.close(); google.closeAllConnections(); });

test('Google sign-in creates an account once, then signs in', async () => {
  const secret = 's'.repeat(40);
  const visit = async () => {
    const start = await fetch(laptop.googleUrl('docpress://auth', createHash('sha256').update(secret).digest('hex')), { redirect: 'manual' });
    const state = new URL(start.headers.get('location')).searchParams.get('state');
    const back = await fetch(`${base}/auth/google/callback?code=abc&state=${state}`, { redirect: 'manual' });
    return new URL(back.headers.get('location')).searchParams;
  };
  sayWho = { sub: `g${Date.now()}`, email: `g${Date.now()}@example.test` };
  const code = (await visit()).get('code');
  await assert.rejects(laptop.googleExchange(code, 'x'.repeat(40)), status(400)); // another app cannot use it
  const first = await laptop.googleExchange((await visit()).get('code'), secret);
  assert.equal(first.suggested.email, sayWho.email);
  await laptop.signup({ signupToken: first.signupToken, name: 'Dr Google', code: env.REGISTRATION_CODE });
  const again = await laptop.googleExchange((await visit()).get('code'), secret);
  assert.equal(again.doctor.hasGoogle, true);
  for (const bad of [{ verified: false }, { audience: 'another-app' }]) { sayWho = { ...sayWho, ...bad }; assert.equal((await visit()).get('error'), 'failed'); sayWho = { sub: sayWho.sub, email: sayWho.email }; }
});

test('spoken dates, times, emails and choices are understood, or left alone', () => {
  const d = (t, back) => shared.spokenDate(t, back, '2026-12-24'); // a Thursday
  for (const [t, want, back] of [['আগামীকাল', '2026-12-25'], ['কালকে', '2026-12-25'], ['গতকাল', '2026-12-23'], ['পরশু দিন', '2026-12-26'], ['আজকে', '2026-12-24'], ['শুক্রবার', '2026-12-25'], ['বৃহস্পতিবার', '2026-12-24'], ['শনিবারে', '2026-12-26'], ['গত শুক্রবার', '2026-12-18'],
    ['সাত দিন পর', '2026-12-31'], ['দুই সপ্তাহ পরে', '2027-01-07'], ['পনেরো জানুয়ারি', '2027-01-15'], ['১৫ জানুয়ারি', '2027-01-15'], ['15 January', '2027-01-15'], ['পাঁচ জানুয়ারি', '2026-01-05', true], ['ছাব্বিশ তারিখ', '2026-12-26'], ['দশ তারিখ', '2027-01-10'], ['tomorrow', '2026-12-25'], ['মাথা ব্যথা', ''], ['একত্রিশ ফেব্রুয়ারি', '']]) assert.equal(d(t, back), want, t);
  for (const [t, want] of [['বিকাল পাঁচটা', '17:00'], ['বিকাল সাড়ে পাঁচটা', '17:30'], ['পাঁচটা ত্রিশ', '17:30'], ['সকাল নয়টা', '09:00'], ['সকাল দশটা পনেরো', '10:15'], ['পৌনে ছয়টা', '17:45'], ['সোয়া সাতটায় সন্ধ্যা', '19:15'], ['দুপুর বারোটা', '12:00'], ['5:30 pm', '17:30'], ['8 am', '08:00'], ['রাত নয়টা', '21:00'], ['কিছু না', '']]) assert.equal(shared.spokenTime(t), want, t);
  assert.equal(shared.spokenEmail('Rahim dot Khan at gmail dot com.'), 'rahim.khan@gmail.com');
  assert.equal(shared.spokenEmail('rahim@example.com'), 'rahim@example.com');
  assert.equal(shared.spokenEmail('রহিম জিমেইল'), '');
  const genders = ['–', 'Male', 'Female', 'Other'].map((label) => ({ label, value: label }));
  for (const [t, want] of [['ছেলে', 'Male'], ['female', 'Female'], ['মহিলা', 'Female'], ['male', 'Male'], ['জানি না', null]]) assert.equal(shared.spokenChoice(t, genders), want, t);
  assert.equal(shared.spokenChoice('রিপোর্ট দেখাবে', shared.APPOINTMENT_KINDS.map(([value, label]) => ({ value, label }))), 'REPORT');
  // One misheard letter is still understood.
  assert.equal(shared.spokenChoice('রিগোর্ট দেখাবে', [{ value: 'NEW', label: 'New patient' }, { value: 'REPORT', label: 'Show report' }]), 'REPORT');
});

test('with encryption on, nothing private is readable in the database', { skip: !locked && 'encryption is off' }, async () => {
  token = (await laptop.register({ email: `locked${Date.now()}@example.test`, password: 'test-password-1', name: 'Dr Lock', code: env.REGISTRATION_CODE })).token;
  const p = await laptop.createPatient({ name: 'Secret Rahima', phone: '01799999991', allergies: 'Secretcillin' });
  assert.equal((await laptop.patients('secret rah'))[0].id, p.id);
  const dump = execFileSync('psql', [url.href, '-Atc', `select row_to_json(p) from "Patient" p union all select row_to_json(s) from "Session" s union all select row_to_json(r) from "Prescription" r union all select row_to_json(c) from "Chunk" c union all select row_to_json(a) from "Appointment" a`], { encoding: 'utf8', maxBuffer: 1e8 });
  assert.match(dump, new RegExp(p.id));
  assert.doesNotMatch(dump, /Secret|01799999991|chiefComplaints|medications":\s*\[|[\u0980-\u09ff]/);
});
