import assert from 'node:assert/strict';
import * as THREE from 'three';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createCollision as current } from '../src/world/collision.js';

const root = new URL('..', import.meta.url).pathname;
const oldSource = execFileSync('git', ['-C', root, 'show',
  '81e04be044082dc0d47eb50ef6bd7eff8ee4b816:src/world/collision.js'], { encoding: 'utf8' });
const baseline = (await import(`data:text/javascript;base64,${Buffer.from(oldSource.replace(
  "'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64')}`)).createCollision;
// Optional negative control: freeze dynamic covers after their first refit.
// The changing-pose comparison must fail; this mutation never touches source.
const createCollision = process.argv.includes('--stale-pose') ? (await import(
  `data:text/javascript;base64,${Buffer.from(readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8')
    .replace('if (cached.version !== p.version) {', 'if (cached.version === -1) {')
    .replace("'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64')}`)).createCollision : current;
const stripTimes = value => JSON.parse(JSON.stringify(value, (key, item) =>
  ['ms', 'buildMs', 'solveMs'].includes(key) ? undefined : item));

// Retain all six roof/edge/raised-pose timelines, including witness ordering.
const source = readFileSync(new URL('./overhead31-regression.mjs', import.meta.url), 'utf8')
  .replace(/^import[\s\S]*?;\n/gm, '');
const run = factory => {
  let result;
  new Function('assert', 'THREE', 'createCollision', 'console', source)(assert, THREE, factory,
    { log: s => { result = JSON.parse(s); } });
  return stripTimes(result);
};
assert.deepEqual(run(createCollision), run(baseline));

// The only new cache is static bucket bounds. Re-register after a geometry
// version/transform change, then vary dynamic pose and explicit arrival at the
// same position. Compare every accepted stage/residual/support, not just flags.
let checks = 0;
for (const dense of [false, true]) {
  const solid = new THREE.Mesh(dense ? new THREE.SphereGeometry(5, 128, 64) :
    new THREE.BoxGeometry(1, 8, 12));
  for (let revision = 0; revision < 3; revision++) {
    if (revision) {
      solid.geometry.translate(.15, .1, -.2);
      solid.position.z += .25;
      solid.geometry.attributes.position.needsUpdate = true;
    }
    const factories = [baseline, createCollision];
    const owners = factories.map(factory => {
      const group = new THREE.Group(), geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(
        [-4, -.4, -.4, -4, .4, -.4, -4, 0, .4], 3).setUsage(THREE.DynamicDrawUsage));
      const mesh = new THREE.Mesh(geometry); mesh.name = 'changing-pose'; group.add(mesh);
      return { c: factory({ sources: [solid] }), group, mesh, f: {
        position: new THREE.Vector3(3, 0, 0), heading: 0, pitch: 0, speed: 20,
        verticalSpeed: 0, targetAlt: 0, turnRate: 0, state: {}, arrivalRevision: 0,
      } };
    });
    for (let step = 0; step < 24; step++) {
      const records = owners.map(({ c, group, mesh, f }) => {
        if (step === 8 || step === 16) f.arrivalRevision++;
        const p = mesh.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, (i - 1) * .4 + (step % 3) * 1.2);
        p.needsUpdate = true;
        mesh.rotation.z = step % 2 ? .2 : -.1;
        c.beginStep(f); f.position.z += step < 12 ? .2 : -.2;
        const contact = c.resolve(f, 1 / 120), body = f.position.toArray();
        group.position.copy(f.position);
        const result = c.protectObject(group, f);
        return stripTimes({ contact, body, posed: f.position.toArray(), result });
      });
      assert.deepEqual(records[1], records[0], `exact state/supports dense=${dense} revision=${revision} step=${step}`);
      checks++;
    }
  }
}
console.log(JSON.stringify({ passed: true, overheadTimelines: 6, changingPoseArrivalRebakeSteps: checks }));
