import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fail, serial } from './core';
import { ask, hasHelper } from './helper';

const KNOWN = ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
export const findBrowser = () => process.env.CHROME_PATH || KNOWN.find((p) => existsSync(p));

/** Whether pages can be opened out of sight: by the desktop app itself, or with an installed browser. */
export const canOpenPages = () => hasHelper || !!findBrowser();

/** Prints HTML with a headless browser, the only dependable way to shape Bangla text in a PDF. */
export function htmlToPdf(html: string): Promise<Buffer> {
  if (hasHelper) {
    return serial('pdf', async () => {
      try { return Buffer.from(await ask<Uint8Array>('pdf', { html }, 30_000)); } catch (e) {
        console.error('pdf failed', (e as Error).message);
        throw fail(502, 'Could not make the PDF. Please try again.');
      }
    });
  }
  const browser = findBrowser();
  // 503 tells the apps to fall back to printing the page themselves.
  if (!browser) throw fail(503, 'PDF files are not available on this server');
  // One at a time: each run starts a whole browser.
  return serial('pdf', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'docpress-'));
    try {
      const page = join(dir, 'page.html');
      const out = join(dir, 'page.pdf');
      await writeFile(page, html, { mode: 0o600 });
      await new Promise<void>((resolve, reject) => {
        const p = spawn(browser, [
          '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions', '--disable-background-networking', '--disable-dev-shm-usage',
          // Containers cannot start the sandbox. The page is our own escaped HTML, and its policy blocks scripts and loading.
          ...(process.env.CHROME_NO_SANDBOX === '1' ? ['--no-sandbox'] : []),
          `--user-data-dir=${join(dir, 'profile')}`, '--no-pdf-header-footer', `--print-to-pdf=${out}`, pathToFileURL(page).href,
        ], { stdio: 'ignore' });
        const timer = setTimeout(() => p.kill('SIGKILL'), 30_000);
        p.on('error', (e) => { clearTimeout(timer); reject(e); });
        p.on('exit', (code) => { clearTimeout(timer); if (code === 0) resolve(); else reject(new Error(`browser exit ${code}`)); });
      });
      return await readFile(out);
    } catch (e) {
      console.error('pdf failed', (e as Error).message);
      throw fail(502, 'Could not make the PDF. Please try again.');
    } finally {
      await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
    }
  });
}
