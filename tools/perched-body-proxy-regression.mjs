import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCollision } from '../src/world/collision.js';

const floor = new THREE.Mesh(new THREE.BoxGeometry(100, 2, 100));
floor.position.y = -1;
const trunk = new THREE.Mesh(new THREE.BoxGeometry(1, 6, 1));
trunk.position.set(2, 3, 0);
const collision = createCollision({ sources: [floor, trunk] });
const group = new THREE.Group();
group.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)));
const position = new THREE.Vector3(0, 1.2, 0);
const f = { position, perched: true, speed: 0, verticalSpeed: 0,
  state: { position, altitude: position.y } };
group.position.copy(position);
collision.beginStep(f);
const clear = collision.protectObject(group, f);
assert.equal(clear.pushes, 0, 'clear rendered standing body must not inherit the airborne proxy');
assert.equal(clear.bodyPushes, 0);
assert.deepEqual(position.toArray(), [0, 1.2, 0]);

position.set(2, 1.2, 0);
group.position.copy(position);
collision.beginStep(f);
const embedded = collision.protectObject(group, f);
assert(embedded.pushes > 0 && embedded.displacement > 0,
  'standing rendered body still responds to actual solid penetration');

position.set(0, 1.2, 0);
group.position.copy(position);
f.perched = false;
collision.beginStep(f);
const airborne = collision.protectObject(group, f);
assert(airborne.pushes > 0, 'airborne root proxy remains active');

const clawGroup = new THREE.Group();
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute([
  0, -1.145, 0, .18, -1.145, 0, 0, -1.145, .02,
], 3));
const claw = new THREE.Mesh(geometry);
claw.name = 'footclaw0';
clawGroup.add(claw);
position.set(0, 1.2, 0);
clawGroup.position.copy(position);
f.perched = true;
const clawCollision = createCollision({ terrain: floor });
clawCollision.beginStep(f);
const clawClear = clawCollision.protectObject(clawGroup, f);
assert.equal(clawClear.pushes, 0,
  'complete padded standing claw triangles must not inherit coarse sphere overhang');
assert.equal(clawClear.terrainLift, 0);

const wingGroup = new THREE.Group(), wingGeometry = new THREE.BufferGeometry(), vertices = [];
for (let i = 0; i < 3000; i++) vertices.push(0, -1.12, 0, .18, -1.12, 0, 0, -1.12, .02);
wingGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)
  .setUsage(THREE.DynamicDrawUsage));
const wing = new THREE.Mesh(wingGeometry);
wing.name = 'leading0';
wingGroup.add(wing);
position.set(0, 1.2, 0);
wingGroup.position.copy(position);
f.perched = true;
collision.beginStep(f);
const wingClear = collision.protectObject(wingGroup, f);
assert.equal(wingClear.pushes, 0,
  'clear complete standing wing triangles must not become a budget-induced pedestal');
assert.equal(wingClear.narrowphase.exhausted, false);

// One source triangle becomes many padded covers. Its completed contact proof
// must not be repeated until the unchanged finite budget reports false contact.
const longTriangle = new THREE.BufferGeometry();
longTriangle.setAttribute('position', new THREE.Float32BufferAttribute([
  -4, -1.165, 0, 4, -1.165, 0, -4, -1.165, .02,
], 3).setUsage(THREE.DynamicDrawUsage));
const repeatedCollision = createCollision({ sources: [floor] });
const repeatedActor = new THREE.Group();
function repeatedProbe(y, copies = 1) {
  const actor = repeatedActor;
  while (actor.children.length < copies) {
    const mesh = new THREE.Mesh(longTriangle);
    mesh.name = 'leading0';
    actor.add(mesh);
  }
  const position = new THREE.Vector3(0, y, 0);
  const flight = { position, perched: true, speed: 0, verticalSpeed: 0,
    state: { position, altitude: y } };
  actor.position.copy(position);
  repeatedCollision.beginStep(flight);
  return repeatedCollision.protectObject(actor, flight);
}
const repeatedClear = repeatedProbe(1.2);
assert(repeatedClear.spheres > 10000, 'exercise repeated refined source-triangle queries');
assert.equal(repeatedClear.pushes, 0, 'a completed clear proof is reusable across its covers');
assert.equal(repeatedClear.narrowphase.exhausted, false);
const repeatedEmbedded = repeatedProbe(1.145);
assert(repeatedEmbedded.pushes > 0 && repeatedEmbedded.displacement > 0,
  'the same mesh at a new pose must not inherit the earlier clear answer');
const unresolved = repeatedProbe(1.2, 2);
assert(unresolved.narrowphase.exhausted && unresolved.recovering && unresolved.pushes > 0,
  'lookup work still consumes the finite budget and exhaustion stays conservative');
console.log(JSON.stringify({ pass: true, clear, embedded, airborne, clawClear, wingClear,
  repeatedClear, repeatedEmbedded, unresolved }));
