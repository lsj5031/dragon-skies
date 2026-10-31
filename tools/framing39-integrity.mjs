import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const root = new URL('../', import.meta.url).pathname;
const base = '1163122c87a9c7bc595d0f0955e5fe56dfd89daa';
const sha = b => createHash('sha256').update(b).digest('hex');
const before = execFileSync('git', ['-C', root, 'show', `${base}:src/main.js`], { encoding: 'utf8' });
const after = readFileSync(root + 'src/main.js', 'utf8');
const start = '// ---------------------------------------------------------------- camera rig', end = '// ---------------------------------------------------------------- simulation';
const withoutRig = s => s.slice(0, s.indexOf(start)) + s.slice(s.indexOf(end));
assert.equal(withoutRig(after), withoutRig(before), 'only camera rig changed');
const protectedPaths = ['src/dragon', 'src/world', 'public', 'src/assettrial/atrium36.js',
  'src/assettrial/courtyard35.js', 'package.json', 'package-lock.json'];
assert.equal(execFileSync('git', ['-C', root, 'diff', base, '--name-only', '--', ...protectedPaths], { encoding: 'utf8' }), '');
let productionFiles = 0;
function scan(path) {
  for (const e of readdirSync(path, { withFileTypes: true })) {
    const p = resolve(path, e.name);
    if (e.isDirectory()) scan(p);
    else if (/\.(js|html)$/.test(p)) {
      const s = readFileSync(p, 'utf8');
      assert(!s.includes('framing39') && !s.includes('courtyard35-sponza'));
      assert(!/window\.__(?:ready|three|world|dragon|advanceFrame|teleport|pose|setTime)\b/.test(s));
      productionFiles++;
    }
  }
}
scan(root + 'dist');
const evidence = process.argv[2] && resolve(process.argv[2]), verified = [];
let path;
if (evidence) {
  path = resolve(evidence, 'framing.json');
  const r = JSON.parse(readFileSync(path));
  assert.equal(r.status, 'PASS');
  assert.equal(r.sources['src/main.js'], sha(after), 'evidence uses current camera source');
  for (const c of r.captures) {
    const b = readFileSync(c.path);
    assert.equal(b.readUInt32BE(16), 1600); assert.equal(b.readUInt32BE(20), 900);
    assert.equal(sha(b), c.sha256);
    if (c.mode === 'candidate') {
      const original = r.captures.find(o => o.mode === 'baseline' && o.name === c.name);
      assert.equal(c.poseSHA256, original.poseSHA256);
    }
    verified.push({ name: c.mode + ':' + c.name, sha256: c.sha256 });
  }
  assert.equal(r.runs[1].lensPath.crossings.length, 0);
  const run = r.runs[1];
  const steps = run.trace.slice(1).flatMap((s, j) => j + 1 === run.resetIndex ? [] :
    [Math.hypot(...s.p.map((v, k) => v - run.trace[j].p[k]))]);
  assert(Math.max(...steps) <= .500001, 'final lens speed capped at 60m/s at 120Hz');
}
const result = { status: 'PASS', cameraOnly: true, protectedPaths, productionFiles, verified,
  evidence: path, note: 'No CG/GPU/FPS/global-safety claim. Strictoutside7max1/membrane/dense244 remain OPEN.' };
if (process.argv[3]) writeFileSync(resolve(process.argv[3]), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ status: 'PASS', productionFiles, verified: verified.length }));
