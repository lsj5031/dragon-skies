import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

// Run the existing, unchanged routes sequentially in one Chrome process and
// context. Only transport, output names and collision revision are adapted.
const root = resolve(new URL('..', import.meta.url).pathname);
const out = resolve(process.argv[2]);
const labels = process.argv[3] === 'pair' ? ['baseline', 'candidate'] : [process.argv[3] ?? 'baseline'];
const timingOnly = process.argv.includes('--timing');
const suites = process.argv.includes('--natural-only') ? ['natural'] : ['natural', 'overhead'];
const base = '81e04be044082dc0d47eb50ef6bd7eff8ee4b816';
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
  protocolTimeout: 120000,
});
let touched = Date.now();
const started = touched;
const watchdog = setInterval(() => {
  if (Date.now() - touched > 480000 || Date.now() - started > 960000) void browser.close();
}, 1000);
try {
for (const label of labels) {
let collision = label === 'baseline' ? execFileSync('git', ['-C', root, 'show',
  `${base}:src/world/collision.js`], { encoding: 'utf8' }) :
  readFileSync(resolve(root, 'src/world/collision.js'), 'utf8');
const sourceHash = createHash('sha256').update(collision).digest('hex');
// Counters are measurement-only; --timing measures the uninstrumented source.
if (!timingOnly) {
collision = collision.replace("import * as THREE from 'three';",
  "import * as THREE from 'three';\nconst counts = { movementCalls:0, movementTriangles:0, closest:0, nearest:0, inside:0 }; (globalThis.__cost32Counters ??= []).push(counts);");
collision = collision.replace('const closestOnTri = (t, px, py, pz, out) => {',
  'const closestOnTri = (t, px, py, pz, out) => { counts.closest++;');
collision = collision.replace('const nearest = (p, maxDist) => {',
  'const nearest = (p, maxDist) => { counts.nearest++;');
collision = collision.replace('const insideAbove = (p) => {',
  'const insideAbove = (p) => { counts.inside++;');
collision = collision.replace("const movementPlanes = (p, r, planes, mesh = 'body-radius') => {",
  "const movementPlanes = (p, r, planes, mesh = 'body-radius') => { counts.movementCalls++;");
collision = collision.replace('if (p.y + reach < t[13] || p.y - reach > t[14]) continue;',
  'counts.movementTriangles++; if (p.y + reach < t[13] || p.y - reach > t[14]) continue;');
}
writeFileSync(resolve(out, `${label}-transport.js`), collision);
const summary = { base, label, timingOnly, browserPID: browser.process().pid, sourceHash,
  transportHash: createHash('sha256').update(collision).digest('hex'),
  renderer: 'headless SwiftShader; synchronous CPU, not GPU/FPS', suites: [] };
  for (const suite of suites) {
    const dir = resolve(out, label, suite); mkdirSync(dir, { recursive: true });
    let page, session;
    const adapter = { launch: async () => ({
      newPage: async () => {
        page = await browser.newPage();
        session = await page.createCDPSession();
        if (!timingOnly) {
          await session.send('Profiler.enable');
          await session.send('Profiler.start');
        }
        return page;
      },
      close: async () => {},
    }) };
    const file = suite === 'natural' ? 'natural-contact27.mjs' : 'overhead31-runtime.mjs';
    let source = readFileSync(resolve(root, 'tools', file), 'utf8');
    source = source.replace(/^import[\s\S]*?;\n/gm, '');
    source = source.replaceAll('import.meta.url', JSON.stringify(new URL(file, import.meta.url).href));
    source = source.replace(/const collisionRevision = process.env.NATURAL_COLLISION_REVISION;/,
      `const collisionRevision = ${JSON.stringify(label === 'baseline' ? base : `working-tree:${sourceHash}`)};`);
    source = source.replace(/const collisionSource = collisionRevision \?[\s\S]*?: null;/,
      'const collisionSource = injectedCollision;');
    source = source.replace(/const old = process.argv.includes\('--baseline'\) \?[\s\S]*?: null;/,
      'const old = injectedCollision;');
    source = source.replace(/const base = '[0-9a-f]{40}';/, `const base = '${base}';`);
    source = source.replaceAll('http://127.0.0.1:5261', 'http://127.0.0.1:5263');
    // Collector owns its progress filename, so route harness-local heartbeats.
    source = source.replaceAll("'progress.jsonl'", "'harness-progress.jsonl'");
    const localProcess = { argv: ['node', file, dir, 'baseline'], env: {
      ...process.env, NATURAL_CONTACT_ORIGIN: 'http://127.0.0.1:5263',
    }, exitCode: 0, exit() {} };
    const names = ['puppeteer', 'assert', 'mkdirSync', 'readFileSync', 'writeFileSync',
      'appendFileSync', 'createHash', 'execFileSync', 'resolve', 'process', 'injectedCollision'];
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    await new AsyncFunction(...names, source)(adapter, assert, mkdirSync, readFileSync,
      writeFileSync, appendFileSync, createHash, execFileSync, resolve, localProcess, collision);
    const profile = timingOnly ? { nodes: [] } : (await session.send('Profiler.stop')).profile;
    if (!timingOnly) writeFileSync(resolve(out, `${label}-${suite}.cpuprofile`), JSON.stringify(profile));
    const counts = timingOnly ? null : await page.evaluate(() =>
      __cost32Counters.reduce((sum, counts) => {
        for (const key in counts) sum[key] = (sum[key] ?? 0) + counts[key];
        return sum;
      }, {}));
    const totals = new Map(), nodes = new Map(profile.nodes.map(n => [n.id, n]));
    for (let i = 0; i < (profile.samples ?? []).length; i++) {
      const n = nodes.get(profile.samples[i]), key = `${n.callFrame.functionName}:${n.callFrame.lineNumber + 1}`;
      totals.set(key, (totals.get(key) ?? 0) + (profile.timeDeltas[i] ?? 0));
    }
    const top = [...totals].sort((a, b) => b[1] - a[1]).slice(0, 30);
    summary.suites.push({ suite, exitCode: localProcess.exitCode, counts, top });
    writeFileSync(resolve(out, `${label}-profile.json`), JSON.stringify(summary, null, 2));
    touched = Date.now();
    await page.close();
  }
console.log(JSON.stringify(summary));
}
} finally { clearInterval(watchdog); await browser.close(); }
