import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import * as THREE from 'three';

const root = new URL('..', import.meta.url).pathname;
const out = resolve(process.argv[2]);
const base = '3f036455b6a0556f8a7b6437943f4aa8a4ad8ae0';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const protectedPaths = ['src/main.js', 'src/dragon', 'src/world', 'src/rendering',
  'public', 'index.html', 'package.json', 'package-lock.json',
  'src/assettrial/characterlook41.js', 'src/assettrial/characterlook41-materials.js',
  'src/assettrial/framing39.js', 'src/assettrial/atrium36.js', 'src/assettrial/courtyard35.js',
  'src/assettrial/bodycalibration40.js', 'src/assettrial/bodycalibration40-entry.js'];
assert.equal(execFileSync('git', ['-C', root, 'diff', base, '--name-only', '--', ...protectedPaths],
  { encoding: 'utf8' }), '', 'trusted protected sources/assets remain exact');
const reports = ['final', 'baseline'].map(name =>
  JSON.parse(readFileSync(resolve(out, name, 'contactvisual42.json'))));
for (const r of reports) {
  assert.equal(r.status, 'PASS');
  assert.equal(r.errors.length, 0);
  assert.equal(r.defaultOff.enabled, false);
  assert.equal(r.fixture.trial.enabled, false);
  assert(r.lifecycle.identity && r.lifecycle.restored.enabled);
  assert.equal(r.lifecycle.disposed.created, r.lifecycle.disposed.released);
  for (const [p, sha] of Object.entries(r.sources))
    assert.equal(hash(readFileSync(resolve(root, p))), sha, p);
  assert.equal(r.captures.length, 36);
  for (const c of r.captures) {
    const png = readFileSync(c.path);
    assert.equal(png.readUInt32BE(16), 1600); assert.equal(png.readUInt32BE(20), 900);
    assert.equal(hash(png), c.sha256);
    assert.equal(hash(JSON.stringify(c.state.matched)), c.matchedSHA256);
    if (c.mode === 'after') {
      const before = r.captures.find(b => b.name === c.name && b.mode === 'before');
      assert.equal(c.matchedSHA256, before.matchedSHA256);
      assert.notEqual(c.sha256, before.sha256);
    }
  }
  const phases = r.captures.filter(c => c.mode === 'after' && c.name.startsWith('phase-'));
  assert.equal(new Set(phases.map(c => c.state.matched.controls.flapPhase)).size, 8);
  assert(phases.every((c, i) => !i || c.state.matched.time > phases[i - 1].state.matched.time));
  assert(r.captures.find(c => c.name === '05-perch-composed').state.matched.perched);
  assert(!r.captures.find(c => c.name === '06-takeoff').state.matched.perched);
  assert.equal(r.calibration.totals.triangles, 79088);
  assert.equal(r.calibration.independent.uncoveredTriangles, 0);
  assert(r.calibration.independent.plane);
  assert.equal(r.calibration.nominalRadius, 3.4);
}
const [posed, baseline] = reports;
assert(posed.calibration.feet.every(f => f.minimum > 0 && f.minimum < .06));
assert(baseline.calibration.feet.every(f => f.minimum > 2));
const get = r => r.captures.find(c => c.name === '05-perch-composed' && c.mode === 'after').state.matched;
const a = get(posed), b = get(baseline);
for (const key of ['camera', 'lights', 'time', 'exposure', 'toneMapping'])
  assert.deepEqual(a[key], b[key], 'same calibration comparison ' + key);
// Calibration changes physical root and support-dependent IK. Retain both,
// never call these a pixel-identical pose or hide that treatment difference.
assert.notDeepEqual(a.position, b.position);
const camera = new THREE.PerspectiveCamera(a.camera.fov, 1600 / 900, .1, 2000);
camera.position.fromArray(a.camera.p); camera.quaternion.fromArray(a.camera.q);
camera.updateMatrixWorld(true);
const projected = [];
for (const row of posed.calibration.rows)
  for (const x of [row.min[0], row.max[0]])
    for (const y of [row.min[1], row.max[1]])
      for (const z of [row.min[2], row.max[2]])
        projected.push(new THREE.Vector3(x, y, z).project(camera).toArray());
assert(projected.every(p => Math.abs(p[0]) < .98 && Math.abs(p[1]) < .98 && Math.abs(p[2]) < 1),
  'conservative full-mesh bounds remain inside composed frame');
const plane = posed.calibration.independent.plane;
const lensFloorGap = new THREE.Vector3(...plane.normal).dot(camera.position) + plane.constant;
assert(lensFloorGap > .3, 'lens above independent authored floor');
const rootFloorGap = new THREE.Vector3(...plane.normal)
  .dot(new THREE.Vector3(...posed.calibration.root)) + plane.constant;
assert(rootFloorGap < 3.39, 'original strict root gate remains RED, never waived');
let maxRelativeStep = 0, maxRotation = 0, resets = 0;
for (let i = 1; i < posed.trace.length; i++) {
  const a = posed.trace[i - 1], b = posed.trace[i];
  const bodyStep = Math.hypot(...b.root.map((v, j) => v - a.root[j]));
  if (bodyStep > 2) { resets++; continue; } // Explicit authored entry resets.
  maxRelativeStep = Math.max(maxRelativeStep, Math.hypot(...b.p.map((v, j) =>
    v - a.p[j] - (b.root[j] - a.root[j]))));
  maxRotation = Math.max(maxRotation, 2 * Math.acos(Math.min(1,
    Math.abs(b.q.reduce((n, v, j) => n + v * a.q[j], 0)))));
}
const current = JSON.parse(readFileSync(resolve(out, 'fold-current-final/report.json')));
const historical = JSON.parse(readFileSync(resolve(out, 'fold-historical/report.json')));
assert.equal(current.rows.length, 12); assert.equal(current.errors.length, 0);
assert(current.rows.every(r => r.intersections.every(n => n === 0)));
assert.equal(historical.rows.length, 12); assert.equal(historical.errors.length, 0);
assert.deepEqual(historical.rows.find(r => r.name === 'takeoff-mid').intersections, [392, 373]);
const production = [];
function scan(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = resolve(dir, e.name);
    if (e.isDirectory()) scan(p);
    else {
      if (/\.(js|html)$/.test(p)) assert(!/contactvisual42|characterlook41|thickness41|__contactvisual42/.test(readFileSync(p, 'utf8')));
      assert(!p.includes('/assettrial/') && !p.includes('/courtyard35/'));
      production.push({ path: p.slice(root.length), sha256: hash(readFileSync(p)) });
    }
  }
}
scan(resolve(root, 'dist'));
const entry = JSON.parse(readFileSync(resolve(out, 'entrytest.json')));
assert.equal(entry.status, 'PASS');
assert.deepEqual(entry.requested, { contact: true, material: true });
const transition = JSON.parse(readFileSync(resolve(out, 'transition-verified/transition.json')));
assert.equal(transition.status, 'PASS');
assert.equal(transition.captures.length, 6);
assert.equal(transition.trusted.filter(e => e.key === 'e' && e.trusted).length, 2);
for (const c of transition.captures) {
  const png = readFileSync(c.path);
  assert.equal(png.readUInt32BE(16), 1600); assert.equal(png.readUInt32BE(20), 900);
  assert.equal(hash(png), c.sha256);
}
const result = { status: 'PASS technical evidence, NOT CG or safety acceptance',
  verifiedOriginalCaptures: reports.reduce((n, r) => n + r.captures.length, 0) + transition.captures.length,
  firstCapture: statSync(resolve(out, 'combined/default-off-entry-before.png')).birthtime.toISOString(),
  protectedPaths, production, actualEntryLifecycle: entry,
  landingTransition: transition.captures.map(c => ({ name: c.name, state: c.state, sha256: c.sha256 })),
  materialAxis: 'Exact camera/light/time/pose/geometry matched within each pair',
  calibrationAxis: { fixed: ['camera', 'lights', 'time', 'exposure', 'toneMapping'],
    changedByTreatment: ['root position', 'support-dependent IK/geometry'],
    baselineFeet: baseline.calibration.feet.map(f => f.minimum),
    posedFeet: posed.calibration.feet.map(f => f.minimum),
    independentNonLimbGap: posed.calibration.independent.minimumNonLimbPlaneGap,
    coverage: posed.calibration.independent },
  safety: { ...posed.safety, traceSamples: posed.trace.length,
    rejectedSamples: posed.trace.filter(s => s.solidSweepBlocked || s.recovering).length,
    originalStrictRootGate: { required: 3.39, measured: rootFloorGap, passed: false },
    verdict: 'OPEN: endpoint clearance is not nonlinear animation/sweep safety' },
  camera: { conservativeBoundsInFrame: true, lensFloorGap, maxRelativeStep, maxRotation, resets,
    scope: 'Actual fixed-step trace and full posed mesh bounds; not an all-map or swept near-plane certificate.' },
  currentFold: '12 phases 0/0', historicalFold: '392/373 retained expected FAIL',
  openNegatives: ['strictoutside7max1', 'membrane', 'dense244'],
  limitations: 'Authored floor, real headless SwiftShader. No GPU/FPS, all-map, literal zero-gap or CG claim.' };
writeFileSync(resolve(out, 'verification.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ status: result.status, captures: result.verifiedOriginalCaptures,
  feet: result.calibrationAxis.posedFeet, bodyGap: result.calibrationAxis.independentNonLimbGap,
  currentFold: result.currentFold, historicalFold: result.historicalFold, safety: result.safety }));
