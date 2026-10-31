import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
const root = fileURLToPath(new URL('../', import.meta.url)), out = resolve(process.argv[2]);
const hash = v => createHash('sha256').update(v).digest('hex');
const git = (...args) => execFileSync('git', ['-C', root, ...args]);
const base = '142cb22100871591ce9afc8cee5d2ad714b72c46';
assert.equal(git('branch', '--show-current').toString().trim(), 'cg/family29-20261101');
git('merge-base', '--is-ancestor', base, 'HEAD');
const p = JSON.parse(readFileSync(join(root, 'public/asset-trial-kit23/PROVENANCE.json')));
assert.equal(p.license, 'CC0-1.0'); assert.equal(p.models.length, 329);
const archive = readFileSync(join(root, 'public/asset-trial-kit23/kenney_nature-kit.zip'));
assert.equal(hash(archive), p.archive.sha256);
assert(/Creative Commons Zero, CC0/.test(readFileSync(join(root, 'public/asset-trial-kit23/License.txt'), 'utf8')));
for (const m of p.models) assert.equal(hash(readFileSync(join(root, 'public/asset-trial-kit23', m.path))), m.sha256);
const protectedFiles = ['src/main.js', 'src/world/natural-vignette.js', 'src/world/collision.js',
  'src/dragon/dragon.js', 'tools/foldtest.mjs', 'tools/ground-blend-pixels.mjs', 'tools/natural-vignette-capture.mjs',
  'tools/natural-vignette-regression.mjs', 'README.md', 'HANDOFF.md', 'package.json', 'package-lock.json'];
for (const path of protectedFiles)
  assert.equal(hash(readFileSync(join(root, path))), hash(git('show', `${base}:${path}`)), path);
assert.equal(git('rev-parse', 'refs/heads/main').toString().trim(), 'f1eff26e043e79b5dc6d5e4e35eb4cce38c94f25');
assert.equal(git('rev-parse', 'refs/tags/1.0').toString().trim(), '24039b57e67cf7d2cb592a51236e09bbe862c430');
assert.equal(git('cat-file', '-t', 'refs/tags/1.0').toString().trim(), 'tag');
const production = {};
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else {
      const bytes = readFileSync(path);
      assert(!/coherent-family|asset-trial-kit23/.test(path));
      if (path.endsWith('.js')) assert(!/coherentFamilyReady|coherent-family|sceneAsset|__world|__three/.test(bytes.toString()));
      production[path.slice(root.length)] = hash(bytes);
    }
  }
}
walk(join(root, 'dist'));
const captures = JSON.parse(readFileSync(join(out, 'captures.json')));
assert.equal(captures.status, 'PASS'); assert.equal(captures.captures.length, 30);
assert.equal(captures.natural28OriginalContextSHA256, captures.family29OriginalContextSHA256);
assert.match(captures.natural28OriginalContextSHA256, /^[0-9a-f]{64}$/);
assert.deepEqual(captures.integration, { status: 'loaded', visible: true });
for (const c of captures.captures) {
  const bytes = readFileSync(join(out, `${c.mode}-${c.name}.png`));
  assert.equal(hash(bytes), c.sha256);
  assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
  const { min, max } = c.framing;
  assert(min[0] > -.95 && max[0] < .95 && min[1] > -.75 && max[1] < .85);
  assert(!(max[0] > .72 && max[1] > .52));
}
const regression = JSON.parse(readFileSync(process.argv[3] ? resolve(process.argv[3]) : join(out, '../regression/regression.json')));
assert.equal(regression.status, 'PASS');
const source = ['src/world/coherent-family.js', 'src/world/map.js', 'tools/coherent-family-capture.mjs',
  'tools/coherent-family-regression.mjs', 'tools/coherent-family-integrity.mjs', 'tools/coherent-family.md'];
writeFileSync(join(out, 'integrity.json'), JSON.stringify({
  status: 'PASS', base, branch: 'cg/family29-20261101', trust: 'authorized local base; no remote',
  archiveSHA256: hash(archive), page: p.page, license: p.license,
  sourceSHA256: Object.fromEntries(source.map(path => [path, hash(readFileSync(join(root, path)))])),
  protectedSHA256: Object.fromEntries(protectedFiles.map(path => [path, hash(readFileSync(join(root, path)))])),
  models: p.models.filter(m => ['tree_oak', 'tree_pineRoundA', 'rock_largeA', 'rock_largeD'].some(n => m.path === `models/${n}.glb`)),
  production, negatives: { strictOutside: 'FAIL 7/max1 at threshold0', currentExact12Phase: '0/0',
    historical: '392/373 expectedFAIL', originalMembrane: 'FAIL retained',
    continuity21: { denseSteps: 244, originalBlocked: 102, gladeBlocked: 54,
      worst: ['124/124', '284/284'], isolatedGlade: [0, 0, 0, 0] }, rerun: false },
}, null, 2) + '\n');
console.log('PASS all 329 local CC0 asset hashes, protected refs/gates, 30 originals and production exclusion');
