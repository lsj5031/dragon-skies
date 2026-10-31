import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname, out = resolve(process.argv[2]);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const reports = ['baseline', 'complete'].map(name => ({
  name, report: JSON.parse(readFileSync(resolve(out, name, 'bodycalibration40.json'))),
}));
const verified = [];
for (const { name, report: r } of reports) {
  assert.equal(r.teardown, 'closed');
  assert.equal(r.fixture.radius, 3.4);
  assert(r.trusted.every(e => e.trusted));
  assert(r.trusted.some(e => e.key === 'e'));
  assert.equal(r.calibration.totals.meshes, 70);
  assert.equal(r.calibration.totals.triangles, 79088);
  assert.equal(r.calibration.independent.uncoveredTriangles, 0);
  assert(r.calibration.independent.plane);
  assert.equal(hash(readFileSync(resolve(out, name, 'observed-collision.js'))), r.observedCollisionSHA256);
  for (const p of ['src/main.js', 'src/dragon/flight.js', 'src/dragon/dragon.js',
    'src/assettrial/atrium36.js', 'src/assettrial/courtyard35.js', 'public/courtyard35/PROVENANCE.json']) {
    const trusted = execFileSync('git', ['-C', root, 'show', '1163122:' + p]);
    assert.equal(hash(trusted), r.sources[p], p + ' retains trusted source');
    assert.equal(hash(readFileSync(resolve(root, p))), r.sources[p]);
  }
  for (const c of r.captures) {
    const png = readFileSync(c.path);
    assert.equal(png.readUInt32BE(16), 1600); assert.equal(png.readUInt32BE(20), 900);
    assert.equal(hash(png), c.sha256);
    verified.push({ run: name, name: c.name, sha256: c.sha256 });
  }
  const sides = r.captures.filter(c => c.name.startsWith('same-pose'));
  assert.equal(sides.length, 2);
  assert.deepEqual(sides[0].state.root, sides[1].state.root, 'same pose, no root motion between cameras');
  if (name === 'complete') {
    for (const p of ['src/assettrial/bodycalibration40.js', 'src/assettrial/bodycalibration40-entry.js',
      'src/assettrial/bodycalibration40.html', 'tools/bodycalibration40-game.mjs'])
      assert.equal(hash(readFileSync(resolve(root, p))), r.sources[p], p + ' final source');
    assert.equal(sides[0].state.time, sides[1].state.time);
    assert.deepEqual(sides[0].state.controls, sides[1].state.controls);
    assert(sides.every(c => c.state.position[1] > c.state.support));
  }
}
const [baseline, trial] = reports.map(r => r.report);
assert.equal(baseline.status, 'PASS');
assert.equal(trial.status, 'FAIL');
assert.match(trial.error, /strict body clearance gate/);
assert(trial.devContract.fourFeetWithin6cm);
assert.equal(trial.devContract.literalZeroGapContact, false);
assert(trial.devContract.renderedBody && trial.devContract.completeCovers);
assert.equal(hash(readFileSync(resolve(root, 'src/world/collision.js'))), trial.sources['src/world/collision.js']);
assert(trial.calibration.feet.every(f => f.minimum > .03 && f.minimum < .06));
assert(baseline.calibration.feet.every(f => f.minimum > 2));
const result = { status: 'RED, not grounded-pose or continuous-safety acceptance',
  verifiedCaptures: verified, baselineGaps: baseline.calibration.feet.map(f => f.minimum),
  experimentGaps: trial.calibration.feet.map(f => f.minimum),
  bodyPlaneGap: trial.calibration.independent.minimumNonLimbPlaneGap,
  productionRadius: 3.4, contract: trial.devContract,
  exactBoundary: 'A root translation cannot rewind an independently crossing posed mesh. The executable animation negative is rejected, not repaired. A pose-step rollback owner is outside this worktree scope.',
  literalContactInfeasibility: 'Every accepted cover retains positive authored 0.03 local-space padding, conservatively transformed with the mesh. A body/foot triangle touching a solid lies inside its padded envelope. Zero rendered-foot gap and nonintersecting padded covers are incompatible without changing that contract.',
  limitations: 'Bounded authored-floor headless software evidence. No all-map, nonlinear animation, GPU/FPS, CG or release acceptance.' };
writeFileSync(resolve(out, 'evidence-verification.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ status: result.status, captures: verified.length,
  baselineGaps: result.baselineGaps, experimentGaps: result.experimentGaps, contract: result.contract }));
