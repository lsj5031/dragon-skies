import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCollision as current } from '../src/world/collision.js';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const createCollision = process.env.BASELINE ? (await import(`data:text/javascript;base64,${Buffer.from(
  execFileSync('git', ['-C', root, 'show', '7f1e06dc8aac4aa07a9315d19ae390297257e5ad:src/world/collision.js'],
    { encoding: 'utf8' }).replace("'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64')}`)).createCollision : current;

// Two exact surfaces: a body contact on one, a remote posed triangle on the
// other. The envelope's correction must not invalidate the body constraint.
const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 30, 30));
const second = new THREE.Mesh(new THREE.BoxGeometry(1, 30, 30));
second.position.set(10, 0, 0);
second.rotation.y = Math.PI / 4;
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute([
  5.35, 0, -.05, 5.35, .1, -.05, 5.35, 0, .05,
], 3));
const group = new THREE.Group();
group.add(new THREE.Mesh(geometry));
const f = { position: new THREE.Vector3(4, 0, 0), speed: 20, targetAlt: 0, pitch: 0, verticalSpeed: 0, state: {} };
const collision = createCollision({ sources: [wall, second] });
group.position.copy(f.position);
collision.beginStep(f);
const result = collision.protectObject(group, f);
assert(collision.nearest(f.position, 10) >= 3.39);
assert((collision.protectObject(group, f).displacement || 0) < .01);
assert(result.pushes > 0, 'the posed triangle really contacts the second solid');
assert.equal(result.recovering, result.solidResidual >= 1e-4);

// A deliberately infeasible local alternating projection with a one-pass
// budget must expose its residual instead of reporting settled recovery.
const trapped = new THREE.Group();
const opposing = new THREE.Mesh(new THREE.BoxGeometry(1, 30, 30));
opposing.position.x = 6;
const tight = createCollision({ sources: [wall, opposing], iterations: 1 });
const embedded = { ...f, position: new THREE.Vector3(3, 0, 0), state: {} };
trapped.position.copy(embedded.position);
tight.beginStep(embedded);
const recovery = tight.protectObject(trapped, embedded);
assert(recovery.recovering && recovery.solidResidual > .01);
assert.equal(recovery.pushes, 1);
console.log(JSON.stringify({ passed: true, clearance: collision.nearest(f.position, 10), result, recovery }));
