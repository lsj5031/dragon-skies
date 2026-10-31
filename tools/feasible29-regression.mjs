import assert from 'node:assert/strict';
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
import { createCollision as current } from '../src/world/collision.js';

const root = new URL('..', import.meta.url).pathname;
const createCollision = process.env.BASELINE ? (await import(`data:text/javascript;base64,${Buffer.from(
  execFileSync('git', ['-C', root, 'show', '971cc9f90c2e479ea045b9809905abb56041c6db:src/world/collision.js'],
    { encoding: 'utf8' }).replace("'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64')}`)).createCollision : current;

// The body must move right, while a displayed triangle on the far side must
// move left. The finite slab admits an upward route, not simultaneous local
// horizontal projections. Keep the real body and complete triangle covers.
const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 4, 30));
const collision = createCollision({ sources: [wall] });
const group = new THREE.Group();
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute([
  -4, -.4, -.4, -4, .4, -.4, -4, 0, .4,
], 3));
const mesh = new THREE.Mesh(geometry); mesh.name = 'opposed-posed-triangle'; group.add(mesh);
const f = { position: new THREE.Vector3(3, 0, 0), heading: 0, pitch: 0, speed: 20,
  verticalSpeed: 0, targetAlt: 0, turnRate: 0, state: {} };
let recovered = false, witness = null, maxStep = 0, steps = 0;
for (; steps < 120; steps++) {
  const before = f.position.clone();
  collision.beginStep(f); collision.resolve(f, 1 / 120);
  group.position.copy(f.position);
  const result = collision.protectObject(group, f);
  maxStep = Math.max(maxStep, before.distanceTo(f.position));
  assert(maxStep <= .250000001, 'one shared body and posed step budget');
  witness ??= result.recoveryWitness?.localBallConflict;
  const d = collision.nearest(f.position, 3.4);
  if (!collision.insideAbove(f.position) && (d < 0 || d >= 3.39) && !result.recovering) {
    const probe = collision.protectObject(group.clone(true), { ...f, position: f.position.clone(), state: {} });
    if (!probe.recovering && (probe.displacement || 0) < .01) { recovered = true; break; }
  }
}
assert(recovered, 'finite opposed body/pose constraints recover within 120 bounded steps');
assert(witness, 'retain exact opposing local constraint witnesses');
const [a, b] = witness;
const sum = new THREE.Vector3(...a.normal).add(new THREE.Vector3(...b.normal));
assert(a.depth + b.depth > .25 * sum.length(), 'check the actual bounded local infeasibility certificate');
assert(new THREE.Vector3(...a.normal).dot(new THREE.Vector3(...b.normal)) < -.99,
  'the fixture really has opposed local constraints, not merely a large single push');
assert.equal(collision.radius, 3.4);
console.log(JSON.stringify({ passed: true, steps: steps + 1, maxStep, final: f.position.toArray(), witness,
  limitation: 'The local linearized constraint certificate is not global natural-scene infeasibility.' }));
