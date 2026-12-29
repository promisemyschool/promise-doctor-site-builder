import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createHmac } from 'node:crypto';
import shared from '@docpress/shared';

/* The connection to Medireviewz, against a stand-in that checks signatures the way the real one does. Uses its own database, because the list is shared by every doctor in it. */
const url = new URL(process.env.DATABASE_URL);
url.pathname = '/docpress_test_catalog';
const SECRET = 'k'.repeat(64);
const env = { ...process.env, DATABASE_URL: url.href, PORT: '4121', AI_PROVIDER: 'fake', UPLOAD_DIR: '/tmp/docpress-test-uploads', AUDIO_KEY: 'ab'.repeat(32), AUTH_RATE_LIMIT: '100', SMS_PROVIDER: 'mock', SMTP_HOST: '', GA_API_SECRET: '', MEDIREVIEWZ_URL: 'http://127.0.0.1:4122', MEDIREVIEWZ_KEY_ID: 'docpress', MEDIREVIEWZ_SECRET: SECRET };
const base = 'http://127.0.0.1:4121';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn) => { for (let i = 0; i < 150; i++) { const v = await fn(); if (v) return v; await sleep(100); } assert.fail('timed out'); };
const status = (n) => (e) => e.status === n;
const psql = (sql) => execFileSync('psql', [url.href, '-Atqc', sql]).toString().trim();

const med = (id, brand, strength = '500 mg') => ({ id, brand, generic: 'Paracetamol', strength, form: 'Tablet', manufacturer: 'Maker' });
const list = [...Array.from({ length: 1500 }, (_, i) => med(`a${String(i).padStart(5, '0')}`, `Filler ${i}`)), med('b1', 'Napadol'), med('b2', 'Napadol', '665 mg'), med('b3', 'Zerotab')].sort((a, b) => (a.id < b.id ? -1 : 1));
let up = true, server, partner, token;
const asked = [], nonces = new Set();
const api = shared.createClient({ baseUrl: base, deviceId: 'laptop', getToken: () => token });
const join = async (n) => { token = undefined; const r = await api.register({ email: `${n}${Date.now()}@example.test`, password: 'test-password-1', name: `Dr ${n}`, code: env.REGISTRATION_CODE }); token = r.token; return r.token; };
const start = () => { server = spawn('node', ['dist/main.js'], { env, stdio: ['ignore', 'ignore', 'ignore'] }); return until(() => fetch(`${base}/health`).then((r) => r.ok, () => false)); };

before(async () => {
  execFileSync('node', ['../../node_modules/prisma/build/index.js', 'migrate', 'deploy'], { env, stdio: 'pipe' });
  psql('delete from "Medicine"; delete from "CatalogTest"; delete from "CatalogSync"');
  partner = createServer((req, res) => {
    const h = (n) => req.headers[`x-partner-${n}`];
    const good = createHmac('sha256', SECRET).update(['v1', 'GET', req.url, h('time'), h('nonce')].join('\n')).digest('hex') === h('signature') && h('key') === 'docpress' && Math.abs(Date.now() / 1000 - h('time')) < 60 && !nonces.has(h('nonce'));
    nonces.add(h('nonce'));
    asked.push({ url: req.url, headers: req.headers, good });
    if (!up || !good) return void res.writeHead(good ? 503 : 401).end();
    const u = new URL(req.url, 'http://x');
    const q = u.searchParams.get('q'), after = u.searchParams.get('after');
    res.setHeader('content-type', 'application/json');
    if (u.pathname.endsWith('/tests')) return res.end(JSON.stringify({ items: [{ id: 't1', name: 'Serum Cortisol' }, { id: 't2', name: 'CBC' }] }));
    if (q !== null) return res.end(JSON.stringify({ items: list.filter((m) => m.brand.toLowerCase().includes(q.toLowerCase())).slice(0, 20) }));
    const rows = list.filter((m) => m.id > after).slice(0, 1000);
    res.end(JSON.stringify({ items: rows, next: rows.length === 1000 ? rows.at(-1).id : '' }));
  }).listen(4122);
  await start();
  await join('Catalog');
});
after(() => { server?.kill(); partner?.close(); partner?.closeAllConnections(); });

test('copies the whole list, then searches Medireviewz itself', async () => {
  await until(async () => (await api.catalog()).medicines === list.length);
  assert.equal(psql('select count(*) from "Medicine" where "sourceId" is not null'), String(list.length));
  asked.length = 0;
  const added = med('b4', 'Napadol Plus');
  list.push(added); // new there, not in the copy yet
  assert.deepEqual((await api.medicines('napadol')).map((m) => m.strength + m.brand), ['500 mgNapadol', '665 mgNapadol', '500 mgNapadol Plus']);
  await api.medicines('napadol'); // answered from memory
  assert.equal(asked.length, 1);
  assert.ok(asked[0].good);
  assert.match(asked[0].url, /^\/api\/partner\/medicines\?q=napadol&limit=20$/);
  assert.ok(!JSON.stringify(asked[0].headers).includes(SECRET));
  assert.deepEqual((await api.medicines('sample')), []); // no made-up medicines beside a real list
  assert.deepEqual((await api.quick()).moreTests, ['Serum Cortisol']); // CBC is built in
  assert.equal((await api.medicines('নাপাডল'))[0].brand, 'Napadol'); // spoken in free mode
});

test('keeps working from the copy when Medireviewz is away', async () => {
  up = false;
  assert.equal((await api.medicines('zerotab'))[0].brand, 'Zerotab');
  up = true;
});

test('own medicines, tests and advice are private to the doctor', async () => {
  const mine = token;
  const m = await api.addMedicine({ brand: 'Napadol Home', generic: 'Mixture', strength: '5 ml', form: 'Syrup' });
  assert.equal((await api.addMedicine({ brand: 'napadol home', generic: '', strength: '5 ML', form: 'syrup' })).id, m.id); // not twice
  assert.equal((await api.medicines('napadol'))[0].brand, 'Napadol Home'); // own first
  await assert.rejects(api.addMedicine({ brand: ' ', generic: '', strength: '', form: '' }), status(400));
  await api.editMedicine(m.id, { brand: 'Napadol Home', generic: 'Mixture', strength: '10 ml', form: 'Syrup' });
  const t = await api.addItem('test', 'Special Serum X');
  assert.equal((await api.addItem('test', 'special serum x')).id, t.id);
  await api.addItem('advice', 'লবণ কম খাবেন');
  assert.deepEqual((await api.quick()).own, { tests: ['Special Serum X'], advice: ['লবণ কম খাবেন'] });
  const own = await api.ownItems();
  assert.deepEqual([own.medicines[0].strength, own.medicineTotal, own.tests.length, own.advice.length], ['10 ml', 1, 1, 1]);
  assert.equal((await api.editItem(t.id, 'Special Serum Y')).text, 'Special Serum Y');

  const shared1 = psql(`select id from "Medicine" where "sourceId"='b1'`);
  await assert.rejects(api.deleteMedicine(shared1), status(404)); // the shared list cannot be changed
  await join('Other');
  assert.deepEqual((await api.ownItems()).tests, []);
  assert.ok(!(await api.medicines('napadol')).some((x) => x.brand === 'Napadol Home'));
  for (const job of [() => api.editMedicine(m.id, { brand: 'x', generic: '', strength: '', form: '' }), () => api.deleteMedicine(m.id), () => api.editItem(t.id, 'x'), () => api.deleteItem(t.id)]) await assert.rejects(job(), status(404));
  token = mine;
  await api.deleteItem(t.id);
  await api.deleteMedicine(m.id);
  assert.equal((await api.ownItems()).medicineTotal, 0);
});

test('quick picks follow what this doctor writes, with the usual dose', async () => {
  const write = async (duration, tests) => {
    const p = await api.createPatient({ name: 'P' });
    const s = await api.createSession(p.id);
    const d = await api.createPrescription(s.id);
    const r = await api.savePrescription(d.id, { ...shared.emptyContent(), investigations: tests, advice: 'Rest', medications: [{ ...shared.emptyMedication(), brand: 'Napadol', strength: '500 mg', form: 'Tablet', frequency: '1+0+1', duration }] }, d.revision);
    await api.finalize(r.id, r.revision);
  };
  await write('5 days', 'CBC');
  await write('5 days', 'CBC\nECG');
  await write('7 days', 'ECG\nCBC');
  let q = await api.quick();
  assert.deepEqual(q.medicines.map((m) => [m.brand, m.count, m.duration]), [['Napadol', 3, '5 days']]); // usual, not last
  assert.deepEqual(q.tests.map((t) => [t.text, t.count]), [['CBC', 3], ['ECG', 2]]);
  assert.deepEqual(q.advice.map((t) => t.text), ['Rest']);
  q = await api.pin({ kind: 'test', text: 'ECG', pinned: true });
  assert.deepEqual(q.tests.map((t) => [t.text, t.pinned]), [['ECG', true], ['CBC', false]]);
  q = await api.pin({ kind: 'medicine', medicine: { ...shared.emptyMedication(), brand: 'Zerotab', strength: '1 mg', form: 'Tablet', frequency: '0+0+1' }, pinned: true });
  assert.deepEqual(q.medicines.map((m) => [m.brand, m.frequency]), [['Zerotab', '0+0+1'], ['Napadol', '1+0+1']]);
  q = await api.pin({ kind: 'test', text: 'ecg', pinned: false });
  assert.equal(q.tests[0].text, 'CBC');
  const mine = token;
  await join('Fresh');
  assert.deepEqual((await api.quick()).medicines, []);
  token = mine;
  await api.deleteAccount();
});

test('the next copy adds, changes and removes, but not when the list looks broken', async () => {
  await join('Later');
  const again = async () => { server.kill(); await new Promise((r) => server.once('exit', r)); psql('update "CatalogSync" set "okAt"=null, "triedAt"=null'); await start(); await until(() => psql('select "triedAt" is not null from "CatalogSync"') === 't'); };
  list.splice(list.findIndex((m) => m.id === 'b3'), 1);
  list.find((m) => m.id === 'b2').strength = '650 mg';
  await again();
  assert.equal(psql(`select string_agg("sourceId"||"strength", ',' order by "sourceId") from "Medicine" where "sourceId" like 'b%'`), 'b1500 mg,b2650 mg,b4500 mg');
  const all = list.splice(0, list.length, list[0]);
  await again();
  assert.equal(psql('select count(*) from "Medicine" where "sourceId" is not null'), String(all.length));
  assert.equal((await api.catalog()).failed, true);
});
