import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const crmOrigin = 'http://localhost:4143';
const clinicalOrigin = 'http://localhost:4142';
const api = process.env.TEST_CRM_URL;
const debuggerOrigin = 'http://127.0.0.1:4144';

async function until(check) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const result = await check().catch(() => null);
    if (result) return result;
    await delay(400);
  }
  assert.fail('Browser step timed out.');
}

const auth = await fetch(api + '/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    identifier: process.env.TEST_DOCTOR_EMAIL,
    password: process.env.TEST_DOCTOR_PASSWORD,
  }),
}).then((response) => response.json());
assert.ok(auth.accessToken);

const target = await until(() => fetch(debuggerOrigin + '/json/list')
  .then((response) => response.json())
  .then((rows) => rows.find((row) => row.type === 'page')));
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let counter = 0;
const pending = new Map();
const contexts = new Map();
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) {
    const callback = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) callback?.reject(new Error(message.error.message));
    else callback?.resolve(message.result);
  } else if (message.method === 'Runtime.executionContextCreated') {
    const context = message.params.context;
    if (context.auxData?.isDefault) contexts.set(context.id, context.origin);
  } else if (message.method === 'Runtime.executionContextDestroyed') {
    contexts.delete(message.params.executionContextId);
  } else if (message.method === 'Runtime.executionContextsCleared') {
    contexts.clear();
  }
});
function rpc(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++counter;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(origin, expression) {
  const contextId = [...contexts].find(([, candidate]) => candidate === origin)?.[0];
  if (!contextId) return null;
  const result = await rpc('Runtime.evaluate', { contextId, expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
}
const click = (origin, word) => until(() => evaluate(origin, `(() => {
  const button = [...document.querySelectorAll('button')].find((b) => b.textContent.includes(${JSON.stringify(word)}) && !b.disabled);
  if (!button) return false;
  button.click();
  return true;
})()`));

try {
  await rpc('Page.enable');
  await rpc('Runtime.enable');
  await rpc('Network.enable');
  await rpc('Browser.grantPermissions', { origin: clinicalOrigin, permissions: ['audioCapture'] });
  await rpc('Browser.grantPermissions', { origin: crmOrigin, permissions: ['audioCapture'] });
  await rpc('Network.setCookie', { name: 'ds_auth', value: '1', url: crmOrigin, path: '/' });
  await rpc('Page.addScriptToEvaluateOnNewDocument', {
    source: `if (location.origin === ${JSON.stringify(crmOrigin)}) {
      localStorage.setItem('ds_access_token', ${JSON.stringify(auth.accessToken)});
      localStorage.setItem('ds_refresh_token', ${JSON.stringify(auth.refreshToken)});
      document.cookie = 'ds_auth=1; path=/; SameSite=Lax';
    }`,
  });
  await rpc('Page.navigate', { url: crmOrigin + '/dashboard/prescriptions' });
  await click(clinicalOrigin, 'New consultation');
  console.log('Browser opened the embedded editor.');
  await until(() => evaluate(clinicalOrigin, `(() => {
    const consent = [...document.querySelectorAll('label')].find((label) => label.textContent.includes('Patient agreed'));
    const checkbox = consent?.querySelector('input');
    if (!checkbox) return false;
    if (!checkbox.checked) checkbox.click();
    return true;
  })()`));
  assert.equal(await evaluate(clinicalOrigin, "document.permissionsPolicy?.allowsFeature('microphone') ?? document.featurePolicy?.allowsFeature('microphone')"), true);
  const file = await readFile(new URL('./fixtures/fever-noisy.ogg', import.meta.url));
  await evaluate(clinicalOrigin, `(() => {
    // Browser MediaRecorder and the application's actual upload/transcription path still run.
    navigator.mediaDevices.getUserMedia = async () => {
      const audio = new AudioContext();
      await audio.resume();
      const raw = Uint8Array.from(atob(${JSON.stringify(file.toString('base64'))}), (value) => value.charCodeAt(0));
      const source = audio.createBufferSource();
      const destination = audio.createMediaStreamDestination();
      source.buffer = await audio.decodeAudioData(raw.buffer);
      source.loop = true;
      source.connect(destination);
      source.start();
      return destination.stream;
    };
    return true;
  })()`);
  await click(clinicalOrigin, 'Start recording');
  await until(() => evaluate(clinicalOrigin, "document.body.innerText.includes('Recording on this device')"));
  console.log('Browser started the simulated microphone.');
  await delay(15_000);
  await click(clinicalOrigin, 'Stop');
  await until(() => evaluate(clinicalOrigin, `(async () => {
    const response = await fetch('http://127.0.0.1:4141' + location.pathname.replace('/session/', '/sessions/'), {
      headers: { Authorization: 'Bearer ' + sessionStorage.getItem('token') },
    });
    if (!response.ok) return false;
    const { chunks } = await response.json();
    return chunks.some(({ status, text }) => status === 'DONE' && /[\\u0980-\\u09ff]{3}/u.test(text)
      && document.body.innerText.includes(text.split(/\\s+/).slice(0, 4).join(' ')));
  })()`));
  console.log('Passed browser iframe sign-in, microphone permission, synthetic recording and displayed transcript.');
} catch (error) {
  console.error('CRM browser state:', await evaluate(crmOrigin, 'location.pathname + " " + document.body.innerText.slice(0, 350)').catch(() => null));
  console.error('Clinical browser state:', await evaluate(clinicalOrigin, 'location.pathname + " " + document.body.innerText.slice(0, 350)').catch(() => null));
  throw error;
} finally {
  socket.close();
}
