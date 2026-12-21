#!/usr/bin/env node
/**
 * Supply-chain / malware scanner for this repo. No dependencies: it must keep
 * working even if node_modules is untrusted.
 *
 * Run:  pnpm security:scan          (whole repo)
 *       pnpm security:scan --staged (only files staged for commit)
 *
 * It fails (exit 1) on anything that looks like the Dec 2026 `init` malware:
 * obfuscated code, huge single lines, scripts that run unknown files before
 * dev/build/start, install hooks, known attacker indicators, and the
 * ~/.node_modules backdoor folder.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, relative, basename, extname } from 'node:path';

const ROOT = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const STAGED = process.argv.includes('--staged');

const SKIP_DIRS = /(^|\/)(node_modules|\.next|dist|build|coverage|\.turbo|\.git)(\/|$)/;
const BINARY_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.svg', '.woff', '.woff2', '.ttf', '.otf', '.pdf', '.mp4', '.zip']);
const SKIP_FILES = new Set(['pnpm-lock.yaml', 'package-lock.json', 'yarn.lock']);
const CODE_EXT = new Set(['.js', '.cjs', '.mjs', '.ts', '.tsx', '.jsx', '.json', '.sh', '.py', '']);
const MAX_LINE = 1000;

// Things we know belong to the attack. Add more as they are found.
const IOCS = [
  /95\.135\.181\.103/, /152\.53\.173\.30/, /172\.67\.207\.180/,
  /npm-ws(-runner)?/, /\.node_modules[\/'"]/, /gs-netcat|gsocket|GS_SECRET/,
  /ld\.so\.preload/, /accounts-socket|terminate-engine/,
];

const OBFUSCATION = [
  { re: /\b_0x[0-9a-f]{4,}\b/i, why: 'obfuscator-style _0x identifiers' },
  { re: /(parseInt\(0x[0-9a-f]+\)[^;]{0,40}){4,}/i, why: 'chained parseInt(0x…) arithmetic (obfuscator)' },
  { re: /(\\x[0-9a-f]{2}){20,}/i, why: 'long \\x-escaped string' },
  { re: /\beval\s*\(\s*(atob|Buffer\.from|unescape|String\.fromCharCode)/, why: 'eval of decoded data' },
  { re: /new\s+Function\s*\(\s*(atob|Buffer\.from)/, why: 'Function() of decoded data' },
  { re: /[A-Za-z0-9+/]{400,}={0,2}/, why: 'very long base64 blob' },
  { re: /(spawn|exec|execSync|fork)\s*\([^)]*['"`]node['"`][^)]*['"`]-e['"`]/, why: 'spawns `node -e` (inline code runner)' },
  { re: /detached\s*:\s*true[\s\S]{0,200}unref\(\)/, why: 'detached background process' },
];

// Config files that run on every dev/build: they should never touch these.
const CONFIG_FILE = /(^|\/)(postcss|tailwind|next|vite|jest|eslint|babel|turbo|webpack|nest-cli)\.config\.(c|m)?(js|ts)$|(^|\/)\.eslintrc\.(c)?js$/;
const CONFIG_DANGER = /require\(['"](child_process|net|http|https|dgram)['"]\)|from ['"](node:)?(child_process|net|dgram)['"]|createRequire|process\.binding|\beval\(/;

const LIFECYCLE = ['preinstall', 'install', 'postinstall', 'prepare', 'prepublish', 'preprepare'];
// Scripts allowed to run a local file before the real command.
const ALLOWED_PRE_RUNNERS = [/^node --require \.\/polyfill-localstorage\.cjs /];

const problems = [];
const add = (file, line, why, sample = '') =>
  problems.push({ file, line, why, sample: sample.trim().slice(0, 120) });

/** Every file under ROOT except ignored folders (used where git is unavailable, e.g. servers). */
function walk(dir = ROOT, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    const rel = relative(ROOT, abs);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.test(rel + '/') && rel !== 'apps/api/uploads') walk(abs, out);
    } else if (entry.isFile() && !/^\.env/.test(entry.name)) {
      out.push(rel);
    }
  }
  return out;
}

function listFiles() {
  const git = (args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean);
  try {
    return STAGED
      ? git(['diff', '--cached', '--name-only', '--diff-filter=ACMR'])
      : git(['ls-files', '--cached', '--others', '--exclude-standard']);
  } catch {
    if (STAGED) {
      console.error('scan: --staged needs git');
      process.exit(2);
    }
    return walk();
  }
}

function scanFile(rel) {
  if (SKIP_DIRS.test(rel) || SKIP_FILES.has(basename(rel))) return;
  const ext = extname(rel).toLowerCase();
  if (BINARY_EXT.has(ext)) return;
  const abs = join(ROOT, rel);
  if (!existsSync(abs) || !statSync(abs).isFile() || statSync(abs).size > 5_000_000) return;
  const text = readFileSync(abs, 'utf8');
  const isCode = CODE_EXT.has(ext);
  const isPublicAsset = rel.includes('/public/');

  // Extensionless file holding JavaScript (how `init` was disguised).
  if (ext === '' && /\b(require\(|module\.exports|import .* from)/.test(text)) {
    add(rel, 1, 'extensionless file containing JavaScript');
  }
  if (CONFIG_FILE.test(rel) && CONFIG_DANGER.test(text)) {
    add(rel, 1, 'build config loads process/network APIs or eval', text.match(CONFIG_DANGER)[0]);
  }
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    if (isCode && !isPublicAsset && line.length > MAX_LINE && ext !== '.json') {
      add(rel, i + 1, `line is ${line.length} chars long (hidden code?)`, line.slice(0, 80));
    }
    for (const re of IOCS) if (re.test(line) && !rel.startsWith('scripts/security/')) add(rel, i + 1, `known attack indicator ${re}`, line);
    if (!isCode || rel.startsWith('scripts/security/')) return;
    for (const { re, why } of OBFUSCATION) if (re.test(line)) add(rel, i + 1, why, line);
  });
}

function scanPackageJson(rel) {
  let pkg;
  try { pkg = JSON.parse(readFileSync(join(ROOT, rel), 'utf8')); } catch { return; }
  for (const [name, cmd] of Object.entries(pkg.scripts || {})) {
    if (LIFECYCLE.includes(name)) add(rel, 0, `install-time script "${name}" runs automatically on install`, cmd);
    // `node <something> && ...` before the real command, like `node init && next dev`.
    const pre = cmd.match(/^\s*node\s+(\S+)\s*&&/);
    if (pre && !ALLOWED_PRE_RUNNERS.some((re) => re.test(cmd)) && !pre[1].startsWith('scripts/security/')) {
      add(rel, 0, `script "${name}" runs "${pre[1]}" before the real command`, cmd);
    }
    if (/curl|wget|\|\s*(sh|bash)|base64\s+-d|node\s+-e/.test(cmd)) add(rel, 0, `script "${name}" downloads or runs inline code`, cmd);
  }
}

function scanMachine() {
  const home = homedir();
  for (const p of ['.node_modules', '.node_modules/.npm-ws.json', '.npm-ws.pid']) {
    if (existsSync(join(home, p))) add(`~/${p}`, 0, 'backdoor folder/file from the Dec 2026 malware is present on this machine');
  }
  try {
    const ps = execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' });
    for (const l of ps.split('\n')) {
      if (/npm-ws|^\s*\d+\s+node -i\s*$/.test(l) && !l.includes('scan.mjs')) add('process', 0, 'malware-like node process running', l);
    }
  } catch { /* ps unavailable */ }
}

const files = listFiles();
for (const f of files) {
  scanFile(f);
  if (basename(f) === 'package.json') scanPackageJson(f);
}
if (!STAGED) {
  // Always check every package.json, even unchanged ones.
  for (const f of listFiles().filter((f) => basename(f) === 'package.json' && !SKIP_DIRS.test(f))) {
    if (!files.includes(f)) scanPackageJson(f);
  }
}
scanMachine();

if (problems.length) {
  console.error(`\n✖ security scan: ${problems.length} problem(s)\n`);
  for (const p of problems) {
    console.error(`  ${p.file}${p.line ? `:${p.line}` : ''}  ${p.why}`);
    if (p.sample) console.error(`      ${p.sample}`);
  }
  console.error('\nDo NOT run, build or commit this. Inspect the files above first.\n');
  process.exit(1);
}
console.log(`✔ security scan: ${files.length} file(s) clean${STAGED ? ' (staged)' : ''}`);
