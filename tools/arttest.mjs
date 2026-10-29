/** Spatial posture regressions, not a duplicate table of pose constants. */
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FlightController } from '../src/dragon/flight.js';
import { DragonRig } from '../src/dragon/anatomy.js';

const flight = new FlightController({ start: new THREE.Vector3(0, 35, 0), ground: () => 10 });
const rig = new DragonRig();
assert.equal(flight.requestLand(), 'landing');
let previous = null, maxJointStep = 0;
function step() {
  flight.update(1 / 120);
  const j = rig.pose(flight.controls, flight.t);
  for (const w of j.wings) {
    const signed = p => p.clone().sub(w.wrist).dot(w.hingeNormal);
    assert(w.armRibs.flat().every(p => signed(p) < 1e-8), 'arm boundary remains inboard of the shared hinge');
    assert(w.ribPoints.flat().every(p => signed(p) > -1e-8), 'finger fan remains outboard of the shared hinge');
  }
  const points = [...j.body, ...j.wings.flatMap(w => [w.elbow, w.wrist, ...w.fingers.map(f => f[3])])];
  if (previous) points.forEach((p, i) => { maxJointStep = Math.max(maxJointStep, p.distanceTo(previous[i])); });
  previous = points.map(p => p.clone());
  assert(points.every(p => [p.x, p.y, p.z].every(Number.isFinite)), 'finite anatomy through transition');
  return j;
}
for (let i = 0; i < 3600 && !flight.perched; i++) step();
assert(flight.perched, 'landing reaches a real perch');
for (let i = 0; i < 480; i++) step();
const j = rig.j;
const tail = j.body.slice(0, rig.TAIL_N);
const tailRange = [Math.min(...tail.map(p => p.y)), Math.max(...tail.map(p => p.y))];
assert(tailRange[0] > -1.5 && tailRange[1] < 0.8, 'standing tail stays low without burying below the feet');
for (const [s, w] of j.wings.entries()) {
  const side = s === 0 ? 1 : -1;
  const tips = w.fingers.map(f => f[3]);
  assert(tips.every(p => p.x * side > 0.2), 'folded tips stay on their own flank');
  assert(Math.max(...tips.map(p => p.x)) - Math.min(...tips.map(p => p.x)) < 0.4, 'digits form a narrow stack, not a fan');
  assert(tips.every(p => p.z < w.wrist.z - 1.3), 'long digits sweep aft instead of shrinking into triangles');
}
const foldedSpan = Math.abs(j.wings[0].fingers[0][3].x - j.wings[1].fingers[0][3].x);
flight.takeOff();
for (let i = 0; i < 240; i++) step();
const flyingSpan = Math.abs(j.wings[0].fingers[0][3].x - j.wings[1].fingers[0][3].x);
assert(flyingSpan > foldedSpan * 3, 'takeoff reopens the actual wing geometry');
assert(maxJointStep < 0.6, 'no per-frame pose teleport during fold/takeoff');
console.log(JSON.stringify({ passed: true, tailRange, foldedSpan, flyingSpan, maxJointStep }));
const heldBreath = [120, 60].map(hz => {
  const f = new FlightController({ start: new THREE.Vector3(0, 120, 0), ground: () => 0 });
  f.fire = 1;
  let maxPitch = 0;
  for (let i = 0; i < hz * 3; i++) {
    f.update(1 / hz);
    maxPitch = Math.max(maxPitch, Math.abs(f.controls.headPitch));
  }
  assert(maxPitch < 0.45, 'held breath is a bounded head pose, not a cumulative neck rotation');
  return { hz, maxPitch, finalPitch: f.controls.headPitch };
});
assert(Math.abs(heldBreath[0].finalPitch - heldBreath[1].finalPitch) < 0.025,
  'breath posture does not accumulate with simulation frequency');
console.log(JSON.stringify({ heldBreath }));
