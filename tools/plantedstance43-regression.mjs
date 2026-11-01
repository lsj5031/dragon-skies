import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { Dragon } from '../src/dragon/dragon.js';
import { installPlantedStance } from '../src/assettrial/plantedstance43-pose.js';

// Unit fixture only: full actual Dragon mesh/rig, no controller or render claim.
// Browser evidence separately exercises natural E and the acquired floor.
const make = () => new Dragon({ start: new THREE.Vector3(0, 1.2, 0),
  ground: () => 0, collision: { contactHeight: () => 0, projectSphere() {} } });
const a = make(), b = make(), canvas = new EventTarget();
for (const d of [a, b]) d.flight.state = { position: d.flight.position,
  quaternion: d.flight.quaternion, altitude: d.flight.position.y };
const original = b._supportPose, api = installPlantedStance(b, canvas);
const limb = o => /^(?:leg|toe|footclaw)\d/.test(o.name);
const meshes = d => {
  const result = [];
  d.group.traverse(o => { if (o.isMesh) result.push(o); });
  return result;
};
const am = meshes(a), bm = meshes(b);
assert.equal(am.length, bm.length);
const same = (all, label) => {
  for (let i = 0; i < am.length; i++) {
    assert.equal(am[i].name, bm[i].name);
    if (!all && limb(am[i])) continue;
    for (const key of ['position', 'normal', 'color']) {
      const x = am[i].geometry.attributes[key], y = bm[i].geometry.attributes[key];
      if (x) assert.deepEqual(y.array, x.array, `${label} ${am[i].name} ${key}`);
    }
    assert.deepEqual(bm[i].position.toArray(), am[i].position.toArray(), label);
    assert.deepEqual(bm[i].quaternion.toArray(), am[i].quaternion.toArray(), label);
    assert.equal(bm[i].visible, am[i].visible);
  }
  assert.deepEqual(b.group.position.toArray(), a.group.position.toArray(), label);
  assert.deepEqual(b.group.quaternion.toArray(), a.group.quaternion.toArray(), label);
};
assert.equal(api.state.enabled, false);
assert.equal(b._supportPose, original);
const rows = [];
let active = 0;
for (let i = 0; i < 237; i++) {
  const supported = i >= 40 && i < 147;
  const fold = i < 40 ? i / 40 : i < 147 ? 1 : 1 - (i - 147) / 89;
  for (const d of [a, b]) {
    d.flight.perched = supported;
    d.flight.t = i / 60;
    Object.assign(d.controls, { wingFold: fold, flapPhase: i * .13,
      frontLegTuck: .5, hindLegTuck: .6 });
  }
  api.setEnabled(true);
  a.repose(1 / 120); b.repose(1 / 120);
  same(!supported, `phase ${i}`);
  if (supported && b._supportBlend >= .995 && api.state.legs.length) {
    if (api.state.applied) active++;
    assert.equal(api.state.legs.length, 4);
    assert(api.state.legs.every(l => l.feasible && l.scale <= l.limit));
  } else assert.equal(api.state.legs.length, 0);
  rows.push({ phase: i, supported, wingFold: fold, exactProtectedMeshes: true,
    exactAllMeshes: !supported });
}
assert(active > 0, 'the supported stance must actually execute');
// Default-off and arrival keep every actual rendered vertex/numeric transform.
api.setEnabled(false);
for (const d of [a, b]) d.repose(0);
same(true, 'disabled');
api.setEnabled(true);
for (const d of [a, b]) {
  d.flight.arrive(new THREE.Vector3(3, 50, 8), .7); d.repose(0);
}
same(true, 'arrival');
assert.equal(b._supportBlend, 0);
// A high arrival cannot become a partial planted hind-foot strut.
for (const d of [a, b]) {
  d.flight.perched = true; d._supportBlend = 1; d.repose(0);
}
assert(!api.state.applied);
assert(api.state.legs.length === 0 || api.state.legs.some(l => !l.feasible));
same(true, 'high unsupported fallback');
for (const d of [a, b]) { d.flight.perched = false; d.repose(0); }
canvas.dispatchEvent(new Event('webglcontextlost'));
assert.equal(api.state.enabled, false); assert.equal(b._supportPose, original);
canvas.dispatchEvent(new Event('webglcontextrestored'));
assert(api.state.enabled);
api.dispose(); api.dispose(); api.setEnabled(true);
assert(api.state.disposed && !api.state.enabled);
assert.equal(b._supportPose, original);
const report = { status: 'PASS', rows, checks: ['237 exact wing/body/head protected phases',
  '130 airborne phases exact all mesh positions/normals/colors/transforms',
  'Default-off method identity', 'Arrival exact', 'Context event restoration',
  'Idempotent disposal and cannot re-enable'] };
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: report.status, phases: rows.length, checks: report.checks }));
