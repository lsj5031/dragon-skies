import assert from 'node:assert/strict';
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
import { createCollision as current } from '../src/world/collision.js';

const root = new URL('..', import.meta.url).pathname;
const createCollision = process.env.BASELINE ? (await import(`data:text/javascript;base64,${Buffer.from(
  execFileSync('git', ['-C', root, 'show', 'a54692d4c2945cba4f09d07f2ede876c268ee9c4:src/world/collision.js'],
    { encoding: 'utf8' }).replace("'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64')}`)).createCollision : current;
const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 30, 30));
const collision = createCollision({ sources: [wall] });
const group = new THREE.Group();
const f = { position: new THREE.Vector3(.1, 0, 0), heading: 0, pitch: 0, speed: 20,
  verticalSpeed: 0, targetAlt: 0, turnRate: 0, state: {} };
const start = f.position.clone();
let recovered = false, maxStep = 0;
for (let i = 0; i < 32; i++) {
  const before = f.position.clone();
  collision.beginStep(f);
  collision.resolve(f, 1 / 120);
  group.position.copy(f.position);
  const result = collision.protectObject(group, f);
  const step = before.distanceTo(f.position);
  maxStep = Math.max(maxStep, step);
  assert(step <= .250000001, 'embedded body plus posed recovery shares a bounded step, not a teleport');
  const d = collision.nearest(f.position, 3.4);
  const residual = collision.insideAbove(f.position) || d >= 0 && d < 3.398;
  if (residual) {
    assert(result.recovering, 'bounded truncation must remain an honest failure');
    assert(result.solidResidual >= .002, 'report the actual unsolved body constraint');
  } else { recovered = true; break; }
}
assert(recovered, 'a feasible embedded body eventually clears the original 3.4m sphere');
assert(collision.nearest(f.position, 4) >= 3.39);
assert(f.position.distanceTo(start) > 3, 'recovery is not disabled');
assert.equal(collision.radius, 3.4);
// A 5m gap cannot hold the unchanged 6.8m body diameter. Bounded
// alternating projections must not claim a feasible/settled local solution.
const opposing = wall.clone(); opposing.position.x = 6;
const trapped = createCollision({ sources: [wall, opposing] });
const actor = { ...f, position: new THREE.Vector3(3, 0, 0), state: {} };
const empty = new THREE.Group();
for (let i = 0; i < 16; i++) {
  const before = actor.position.clone();
  trapped.beginStep(actor); trapped.resolve(actor, 1 / 120);
  empty.position.copy(actor.position);
  const result = trapped.protectObject(empty, actor);
  assert(before.distanceTo(actor.position) <= .250000001);
  assert(result.recovering && result.solidResidual > .01);
  assert(trapped.nearest(actor.position, 4) < 3.39, 'retain the infeasible clearance failure');
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(100, 100).rotateX(-Math.PI / 2));
const hillside = createCollision({ sources: [wall], terrain: ground });
const low = { ...f, position: new THREE.Vector3(.1, 0, 0), state: {} };
const lowStart = low.position.clone(), posed = new THREE.Group();
const triangle = new THREE.BufferGeometry();
triangle.setAttribute('position', new THREE.Float32BufferAttribute([-.1, -1, 0, .1, -1, 0, 0, -1, .1], 3));
posed.add(new THREE.Mesh(triangle));
hillside.beginStep(low); hillside.resolve(low, 1 / 120);
posed.position.copy(low.position);
const limitedLift = hillside.protectObject(posed, low);
assert(lowStart.distanceTo(low.position) <= .250000001);
assert(limitedLift.recoveryLimited && limitedLift.terrainResidual > .1 && limitedLift.recovering,
  'a truncated posed hillside lift must report its final unsolved terrain constraint');
console.log(JSON.stringify({ passed: true, maxStep, final: f.position.toArray(),
  clearance: collision.nearest(f.position, 4), infeasibleStepsRetained: 16,
  truncatedTerrainResidual: limitedLift.terrainResidual }));
