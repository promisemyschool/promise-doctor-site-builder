import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serial } from '../core';
import { hasHelper, openPage } from '../helper';
import { canOpenPages, findBrowser } from '../pdf';
import { TextBox, boxesToText } from './ocr-lines';

/*
 * Reads a photo on this server with DocRev's PaddleOCR reader, which is made for a browser.
 * A hidden browser opens a page that only this process can reach. The photo goes nowhere else.
 */
const FILES: Record<string, string> = {
  'worker.js': 'text/javascript', 'ort-wasm-simd-threaded.mjs': 'text/javascript', 'ort-wasm-simd-threaded.wasm': 'application/wasm',
  'PP-OCRv6_small_det_onnx_infer.tar': 'application/x-tar', 'PP-OCRv6_small_rec_onnx_infer.tar': 'application/x-tar',
};
const dir = () => process.env.OCR_MODEL_DIR || './models/ocr';
export const readerInstalled = () => canOpenPages() && Object.keys(FILES).every((f) => existsSync(join(dir(), f)));
const TIMEOUT = 120_000;

const PAGE = `<!doctype html><script type="module">
const send = (body) => fetch('result', { method: 'POST', body: JSON.stringify(body) });
try {
  const full = await createImageBitmap(await (await fetch('photo')).blob());
  const scale = Math.min(1, 1600 / Math.max(full.width, full.height));
  const image = scale < 1 ? await createImageBitmap(full, { resizeWidth: Math.round(full.width * scale), resizeHeight: Math.round(full.height * scale), resizeQuality: 'high' }) : full;
  const w = new Worker('/ocr/v1/worker.js', { type: 'module' });
  w.onmessage = ({ data }) => { if (data.type === 'done' || data.type === 'error') void send(data); };
  w.onerror = (e) => void send({ type: 'error', message: e.message || 'worker failed' });
  w.postMessage({ image }, [image]);
} catch (e) { void send({ type: 'error', message: String(e) }); }
</script>`;

/** Opens a page out of sight and returns how to close it. */
async function openHidden(url: string, failed: (message: string) => void): Promise<() => Promise<void> | void> {
  if (hasHelper) return openPage(url, failed);
  const profile = await mkdtemp(join(tmpdir(), 'docpress-ocr-'));
  const p = spawn(findBrowser()!, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions', '--disable-background-networking', '--disable-sync', '--disable-dev-shm-usage', '--remote-debugging-pipe',
    ...(process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : []),
    `--user-data-dir=${profile}`, url,
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  p.on('error', (e) => failed(e.message));
  p.on('exit', (code) => failed(`browser exit ${code}`));
  return () => { p.kill('SIGKILL'); return rm(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }).catch(() => {}); };
}

export function readTextOnDevice(jpeg: Buffer): Promise<string> {
  // One at a time: each run starts a whole browser.
  return serial('ocr', async () => {
    const started = Date.now();
    const secret = randomBytes(24).toString('hex');
    let settle!: (r: { boxes?: TextBox[]; message?: string }) => void;
    const answer = new Promise<{ boxes?: TextBox[]; message?: string }>((r) => { settle = r; });
    const server = createServer((req, res) => {
      const path = (req.url ?? '').split('?')[0];
      // These let the reader use several processor cores.
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
      res.setHeader('Cache-Control', 'no-store');
      const file = path.startsWith('/ocr/v1/') ? path.slice(8) : '';
      if (file in FILES) { res.setHeader('Content-Type', FILES[file]); return void createReadStream(join(dir(), file)).on('error', () => res.destroy()).pipe(res); }
      if (path === `/${secret}/`) { res.setHeader('Content-Type', 'text/html'); return void res.end(PAGE); }
      if (path === `/${secret}/photo`) { res.setHeader('Content-Type', 'image/jpeg'); return void res.end(jpeg); }
      if (path === `/${secret}/result` && req.method === 'POST') {
        const parts: Buffer[] = [];
        let size = 0;
        req.on('data', (d: Buffer) => { size += d.length; if (size > 5_000_000) req.destroy(); else parts.push(d); });
        req.on('end', () => { res.end(); try { settle(JSON.parse(Buffer.concat(parts).toString())); } catch { settle({ message: 'bad answer' }); } });
        return;
      }
      res.statusCode = 404;
      res.end();
    });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    const close = await openHidden(`http://127.0.0.1:${(server.address() as AddressInfo).port}/${secret}/`, (message) => settle({ message }));
    const timer = setTimeout(() => settle({ message: 'timed out' }), TIMEOUT);
    try {
      const { boxes, message } = await answer;
      if (!boxes) throw new Error(message || 'no answer');
      console.log(`photo read on device ok ${Date.now() - started}ms`);
      return boxesToText(boxes);
    } finally {
      clearTimeout(timer);
      const closed = close();
      server.close();
      server.closeAllConnections();
      await closed;
    }
  });
}
