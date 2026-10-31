import assert from 'node:assert/strict';
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
import { createCollision as current } from '../src/world/collision.js';

const root = new URL('..', import.meta.url).pathname;
const createCollision = process.env.BASELINE ? (await import(`data:text/javascript;base64,${Buffer.from(
  execFileSync('git', ['-C', root, 'show', '5a7aed43b8ca8a07e5f59d42a3f515371af5109f:src/world/collision.js'],
    { encoding: 'utf8' }).replace("'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64')}`)).createCollision : current;
function fixture(overhead = false) {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 30));
  const sources = [wall];
  if (overhead) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(12, 1, 12));
    roof.position.set(0, 5, 0); sources.push(roof);
  }
  const collision = createCollision({ sources });
  const group = new THREE.Group(), geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-4, -.4, -.4, -4, .4, -.4, -4, 0, .4], 3));
  const mesh = new THREE.Mesh(geometry); mesh.name = 'opposed-posed-triangle'; group.add(mesh);
  const actor = { position: new THREE.Vector3(3, 0, 0), heading: 0, pitch: 0, speed: 20,
    verticalSpeed: 0, targetAlt: 0, turnRate: 0, state: {}, arrivalRevision: 0 };
  return { collision, group, actor };
}
const rows = [];
const failures = [];
for (const overhead of [false, true]) {
  const { collision: c, group, actor: f } = fixture(overhead);
  const trace = [];
  for (let i = 0; i < 48; i++) {
    const before = f.position.clone();
    c.beginStep(f);
    // Actual order: beginStep -> integration -> body -> posed, with changing
    // input and a downward proposal. No direct actor writes during recovery.
    const requested = new THREE.Vector3(0, i === 12 ? -.12 : 0, i < 16 ? .2 : -.2);
    f.position.add(requested);
    c.resolve(f, 1 / 120);
    group.position.copy(f.position);
    const result = c.protectObject(group, f);
    const motion = f.position.clone().sub(before);
    assert(motion.length() <= .250000001, 'shared actual-path step budget');
    const inside = c.insideAbove(f.position), distance = c.nearest(f.position, 4);
    if (inside || distance >= 0 && distance < 3.39)
      assert(result.recovering, 'never call an overlapping overhead/body state recovered');
    trace.push({ motion: motion.toArray(), recovering: result.recovering, residual: result.solidResidual,
      inside, distance });
    if (result.recoveryWitness?.linearResidual > .01 || i > 0 && trace[i - 1].recovering) {
      if (!(motion.z * requested.z > .0001)) failures.push({ overhead, step: i,
        reason: 'persistent escape swallowed tangential player movement', motion: motion.toArray() });
    }
  }
  assert.equal(c.radius, 3.4);
  rows.push({ overhead, trace, final: f.position.toArray() });
}
// An explicit arrival may be at exactly the same position. Its neutral pose
// and recovery history must match a fresh collision owner, not stale escape.
const reused = fixture(), fresh = fixture();
reused.collision.beginStep(reused.actor);
reused.collision.resolve(reused.actor, 1 / 120);
reused.group.position.copy(reused.actor.position);
reused.collision.protectObject(reused.group, reused.actor);
fresh.actor.position.copy(reused.actor.position);
reused.actor.arrivalRevision++;
reused.group.clear(); fresh.group.clear();
for (const x of [reused, fresh]) {
  x.collision.beginStep(x.actor); x.collision.resolve(x.actor, 1 / 120);
  x.group.position.copy(x.actor.position); x.collision.protectObject(x.group, x.actor);
}
const arrivalDifference = reused.actor.position.distanceTo(fresh.actor.position);
if (arrivalDifference >= 1e-8) failures.push({ reason: 'same-position arrival retains stale escape', arrivalDifference });
console.log(JSON.stringify({ passed: failures.length === 0, rows, arrivalDifference, failures }));
assert.equal(failures.length, 0, 'continuous control and same-position arrival recovery contract');
