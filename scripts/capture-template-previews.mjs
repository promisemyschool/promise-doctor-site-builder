#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'apps/web/public/templates/previews');
const chrome =
  process.env.CHROME_PATH ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const baseUrl = process.env.PREVIEW_BASE_URL || 'http://localhost:3000';
const specialties = [
  'cardiology',
  'dermatology',
  'pediatrics',
  'gynecology',
  'orthopedic',
  'medicine',
  'general',
  'dental',
  'surgery',
  'ophthalmology',
  'psychiatry',
  'ent',
  'neurology',
];
const slugs =
  process.argv.slice(2).length > 0
    ? process.argv.slice(2)
    : specialties.flatMap((specialty) =>
        [1, 2, 3, 4, 5, 6].map((variant) => `${specialty}-0${variant}`),
      );

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk);
    });
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} failed (${code}): ${stderr.slice(-400)}`));
    });
  });
}

async function capture(slug) {
  const userDataDir = mkdtempSync(join(tmpdir(), `doctorsite-preview-${slug}-`));
  const pngPath = join(tmpdir(), `${slug}-preview.png`);
  const webpPath = join(outDir, `${slug}.webp`);
  try {
    await run(chrome, [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${userDataDir}`,
      '--window-size=1440,900',
      '--virtual-time-budget=8000',
      `--screenshot=${pngPath}`,
      `${baseUrl}/site-demo/${slug}?thumb=1`,
    ]);
    if (!existsSync(pngPath) || statSync(pngPath).size < 10000) {
      throw new Error(`Screenshot for ${slug} was empty`);
    }
    await run('cwebp', ['-quiet', '-q', '78', pngPath, '-o', webpPath]);
  } finally {
    rmSync(pngPath, { force: true });
    rmSync(userDataDir, { recursive: true, force: true });
  }
}

async function main() {
  mkdirSync(outDir, { recursive: true });
  for (const slug of slugs) {
    process.stdout.write(`Capturing ${slug}...\n`);
    await capture(slug);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
