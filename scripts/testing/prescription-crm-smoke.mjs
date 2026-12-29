import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const crm = process.env.TEST_CRM_URL ?? 'http://127.0.0.1:4140/v1';
const clinical = process.env.TEST_CLINICAL_URL ?? 'http://127.0.0.1:4141';
const credentials = {
  identifier: process.env.TEST_DOCTOR_EMAIL ?? 'doctor@doctorsite.app',
  password: process.env.TEST_DOCTOR_PASSWORD,
};
assert.ok(credentials.password, 'Use a synthetic test account.');

async function request(base, path, { token, data, method, form, status, device = 'crm-test' } = {}) {
  const response = await fetch(base + path, {
    method: method ?? (data || form ? 'POST' : 'GET'),
    headers: {
      ...(token && { Authorization: 'Bearer ' + token }),
      ...(data && { 'Content-Type': 'application/json' }),
      'X-Device-Id': device,
    },
    body: form ?? (data ? JSON.stringify(data) : undefined),
  });
  if (status) {
    assert.equal(response.status, status, path + ' ' + await response.text());
    return;
  }
  if (!response.ok) assert.fail(path + ' ' + response.status + ' ' + await response.text());
  return response.headers.get('content-type')?.includes('application/pdf')
    ? new Uint8Array(await response.arrayBuffer())
    : response.json();
}

const auth = await request(crm, '/auth/login', { data: credentials });
const token = auth.accessToken;
assert.ok(token);
await request(crm, '/prescriptions/launch', { data: {}, status: 401 });
await request(clinical, '/internal/crm/launch', { data: {}, status: 401 });
await request(clinical, '/auth/options', { status: 404 });
await request(clinical, '/AUTH/options', { status: 404 });
const chambers = await request(crm, '/chambers', { token });
const chamberId = chambers[0].id;

const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
const appointments = await request(crm, '/appointments?status=all&pageSize=100', { token });
const a = appointments.items.find((row) => row.status === 'ACCEPTED' && row.chamberId === chamberId);
assert.ok(a, 'Seed an accepted synthetic appointment for the test doctor.');
const lead = await request(crm, '/prescriptions/queue/' + a.id, { token, data: { state: 'WAITING' } });
assert.ok(lead.serial > 0);
const next = await request(crm, '/prescriptions/desk/next?chamberId=' + chamberId, { token });
assert.equal(next.id, a.id);
const staffPhone = '017' + String(Math.floor(Math.random() * 100_000_000)).padStart(8, '0');
const staffPassword = 'SyntheticDesk123!';
const staff = await request(crm, '/staff', {
  token, data: { fullName: 'Fictional Assistant', phone: staffPhone, password: staffPassword },
});
const staffAuth = await request(crm, '/auth/login', { data: { identifier: staffPhone, password: staffPassword } });
const staffToken = staffAuth.accessToken;
await request(crm, '/prescriptions/launch', { token: staffToken, data: {}, status: 403 });
await request(crm, '/prescriptions/queue/' + a.id, { token: staffToken, data: { state: 'WAITING' }, status: 403 });
await request(crm, '/prescriptions/desk/assignments/' + staff.id, { token, data: { chamberIds: [chamberId] } });
const desk = await request(crm, '/appointments?desk=true&status=all', { token: staffToken });
assert.equal(desk.items.find((row) => row.id === a.id)?.queue?.serial, lead.serial);
await request(crm, '/prescriptions/queue/' + a.id, { token: staffToken, data: { state: 'WAITING' } });
await request(crm, '/prescriptions/queue/' + a.id, { token: staffToken, data: { state: 'WITH_DOCTOR' }, status: 403 });
const launch = () => request(crm, '/prescriptions/launch', { token, data: { appointmentId: a.id } });
const [visit, reopened] = await Promise.all([launch(), launch()]);
assert.equal(visit.sessionId, reopened.sessionId);
const queued = await request(crm, '/prescriptions/queue/' + a.id, { token });
assert.deepEqual(queued, { serial: lead.serial, state: 'WITH_DOCTOR' });
const call = (path, opts) => request(clinical, path, { token: visit.token, ...opts });
await call('/me', { method: 'PATCH', data: { engine: 'gemini' }, status: 403 });
await call('/me', { method: 'DELETE', status: 404 });
const base = '/sessions/' + visit.sessionId;
const opened = await call(base);
assert.equal(opened.patient.name, a.patientName);
assert.equal(opened.chamber.id, chamberId);
await call(base + '/recording', { data: { action: 'start' }, status: 400 });
await call(base + '/recording', { data: { action: 'start', consent: true } });
await call(base + '/recording', { data: { action: 'start' }, device: 'second-device', status: 409 });

async function upload(path, name, seq) {
  const blob = await readFile(new URL('./fixtures/' + name + '-noisy.ogg', import.meta.url));
  const form = new FormData();
  form.append('audio', new Blob([blob], { type: 'audio/ogg' }), name + '.ogg');
  form.append('clientId', name + '-noisy-01');
  form.append('seq', String(seq));
  await call(path + '/chunks', { form });
}
async function transcribed(path, expected) {
  for (let attempt = 0; attempt < 80; attempt++) {
    const current = await call(path);
    if (current.chunks.some(({ status }) => status === 'FAILED')) assert.fail('Speech recognition failed');
    if (current.chunks.length === expected && current.chunks.every(({ status }) => status === 'DONE')) {
      for (const { text } of current.chunks) assert.match(text, /[\u0980-\u09ff]{2}/u);
      return current.chunks.map(({ text }) => text);
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.fail('Transcription timed out.');
}
await upload(base, 'fever', 0);
await upload(base, 'fever', 0);
console.log('Fever consultation recognition:', await transcribed(base, 1));
await call(base + '/recording', { data: { action: 'stop' } });

const second = await call('/sessions', { data: {} });
assert.notEqual(second.id, visit.sessionId);
const walkIn = '/sessions/' + second.id;
await call(walkIn + '/recording', { data: { action: 'start', consent: true } });
await upload(walkIn, 'review', 0);
console.log('Follow-up consultation recognition:', await transcribed(walkIn, 1));
await call(walkIn + '/recording', { data: { action: 'stop' } });

const draft = await call(base + '/prescriptions', { data: {} });
const updated = await call('/prescriptions/' + draft.id, { method: 'PATCH', data: {
  content: { ...draft.content, advice: 'Fictional test instructions.' }, revision: draft.revision,
} });
await call('/prescriptions/' + draft.id, { method: 'PATCH', data: {
  content: draft.content, revision: draft.revision,
}, status: 409 });
const final = await call('/prescriptions/' + draft.id + '/finalize', { data: { revision: updated.revision } });
assert.equal(final.status, 'FINALIZED');
const amendment = await call(base + '/prescriptions', { data: {} });
assert.equal(amendment.version, final.version + 1);
await call('/prescriptions/' + final.id, { method: 'PATCH', data: {
  content: draft.content, revision: final.revision,
}, status: 409 });
const pdf = await call('/prescriptions/' + final.id + '/pdf');
assert.equal(Buffer.from(pdf.subarray(0, 4)).toString(), '%PDF');
await request(clinical, '/prescriptions/' + final.id + '/pdf', { status: 401 });
await request(crm, '/prescriptions/queue/' + a.id, { token, data: { state: 'SEEN' } });
await request(crm, '/staff/' + staff.id, { token, method: 'DELETE' });
console.log('Passed CRM booking, concurrent launch, two noisy recordings, revision conflict, finalization, amendment and private PDF checks for', day);
