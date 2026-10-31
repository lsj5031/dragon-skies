import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, basename } from 'node:path';
import { Triangle, Vector3 } from 'three';

const root = resolve(process.argv[2]);
const read = name => JSON.parse(readFileSync(resolve(root, name, 'report.json')));
const before = read('verified-before'), after = read('verified-after');
const hash = x => createHash('sha256').update(x).digest('hex');
const stripTiming = x => Array.isArray(x) ? x.map(stripTiming) : x && typeof x === 'object' ?
  Object.fromEntries(Object.entries(x).filter(([k]) => !['ms', 'buildMs', 'solveMs'].includes(k))
    .map(([k, v]) => [k, stripTiming(v)])) : x;
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const checks = [];
for (const report of [before, after]) {
  // Deliberately retain the failed requested head-contact gate. A bounded
  // impossibility proof is a different result, not a renamed contact PASS.
  assert.equal(report.status, 'FAIL');
  assert.deepEqual(report.errors, []);
  assert.equal(report.cases.length, 2);
  assert.equal(report.geometry.status, 'BOUNDED_GEOMETRY_IMPOSSIBILITY');
  assert.equal(report.geometry.sampledPoses, 542);
  const cases = report.cases.map((c, ci) => {
    assert(c.initial.bodyDistance > 3.4 && !c.initial.inside);
    assert.equal(c.initial.fullposed.displacement, 0);
    assert.equal(c.initial.headCover.pushes, 0);
    assert(c.initial.headCover.spheres > 0);
    assert.deepEqual(c.initial.headBounds.bodyCenter, c.initial.position);
    assert.equal(c.witnesses.length, 0);
    assert.equal(c.passed, false);
    assert.equal(c.thinSolidCrossings.length, 0);
    assert(c.input.events.length && c.input.events.every(e => e.trusted));
    assert(c.input.sprint && c.input.manual && c.input.turn === 0);
    assert.equal(c.trace.length, ci ? 450 : 90);
    const bounds = [c.initial.headBounds, ...c.trace.map(t => t.headBounds)];
    for (const b of bounds) {
      assert.equal(b.bodyRadius, 3.4);
      assert.equal(b.parts.length, 14);
      assert(b.parts.some(p => p.mesh === 'skull' && p.triangles === 29568));
      for (const p of b.parts) {
        assert(p.maxRadius < 3.4, `${p.mesh} must remain inside the physical body sphere`);
        assert(Math.abs(distance(p.farthest.position, b.bodyCenter) - p.maxRadius) < 1e-9);
      }
    }
    for (let i = 1; i < c.samples.length; i++) {
      const elapsed = c.samples[i].t - c.samples[i - 1].t;
      assert(Math.abs(elapsed - (ci ? 10 : 2) / 120) < 1e-10,
        'frame spikes still use at most ten ordinary fixed steps');
    }
    for (const t of c.trace) {
      assert.deepEqual(t.headBounds.bodyCenter, t.before.position);
      assert(!t.after.inside && t.after.bodyDistance > 3.4);
      assert(t.before.speed <= 34 && t.after.speed <= 34);
      assert.equal(t.fullposed.displacement, 0);
      assert(!t.fullposed.recovering && t.result.solidResidual === 0);
      assert(!t.head?.pushes, 'no head-only posed-cover witness');
    }
    const g = c.trace[0].headGeometry, s = g.surface;
    assert.equal(g.mesh, 'skull');
    assert(Number.isInteger(g.vertexIndex) && Number.isInteger(s.faceIndex));
    const tri = new Triangle(...s.triangle.map(p => new Vector3(...p)));
    const q = tri.closestPointToPoint(new Vector3(...g.vertex), new Vector3());
    assert(q.distanceTo(new Vector3(...s.point)) < 1e-9);
    assert(Math.abs(distance(g.vertex, s.point) - s.distance) < 1e-9);
    return { name: c.spec.name, initialBodyDistance: c.initial.bodyDistance,
      steps: c.trace.length, playerBodyContactSteps: c.bodyContactSteps,
      headOnlyWitnesses: c.witnesses.length, headCoverResponses: c.trace.filter(t => t.head?.pushes).length,
      incidentalWingResponses: c.trace.filter(t => t.wing?.pushes).length,
      selectedVertexCrossings: c.trace.filter(t => t.motion?.crossing).length,
      thinSolidCrossings: c.thinSolidCrossings.length,
      maxHeadRadius: Math.max(...bounds.map(b => b.completeHeadMaxRadius)),
      maxPosedRequery: Math.max(...c.trace.map(t => t.fullposed.displacement)),
      nearestSelectedVertexSurface: g };
  });
  checks.push(cases);
}
assert.deepEqual(after.sources, before.sources);
assert.deepEqual(after.asset, before.asset);
assert.deepEqual(after.contactAsset, before.contactAsset);
assert.deepEqual(stripTiming(after.cases), stripTiming(before.cases));
assert.deepEqual(after.geometry, before.geometry);
assert.equal(before.captures.length, 6);
assert.equal(after.captures.length, 6);
const captures = before.captures.map((a, i) => {
  const b = after.captures[i];
  assert.equal(basename(a.path), basename(b.path));
  assert.deepEqual(stripTiming(a.state), stripTiming(b.state));
  for (const c of [a, b]) {
    const data = readFileSync(c.path);
    assert.equal(data.readUInt32BE(16), 1600);
    assert.equal(data.readUInt32BE(20), 900);
    assert.equal(hash(data), c.sha256);
    assert.equal(c.state.fullposed.displacement, 0);
  }
  return { name: basename(a.path), before: a.sha256, after: b.sha256, byteEqual: a.sha256 === b.sha256 };
});
const result = { status: 'PASS', meaning: 'Bounded negative evidence and matched originals, not head-contact success',
  geometry: before.geometry, cases: checks[0], exactStatePairs: captures.length,
  byteEqualPairs: captures.filter(c => c.byteEqual).length, captures };
writeFileSync(resolve(root, 'comparison.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
