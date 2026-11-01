import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { Dragon } from '../src/dragon/dragon.js';
import { DragonRig } from '../src/dragon/anatomy.js';
import { FlightController } from '../src/dragon/flight.js';
import { createCollision } from '../src/world/collision.js';

const root = new URL('..', import.meta.url).pathname;
const base = '09277dec6efbb17fe8a1246543910eb37b0e649c';
let script = readFileSync(new URL('./contact9-bounds-regression.mjs', import.meta.url), 'utf8')
  .replaceAll('6efe47e4cbd9097a288e87cd010167671ccb7b68', base)
  .replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replaceAll("import.meta.resolve('three')", JSON.stringify(import.meta.resolve('three')))
  .replace("const root = new URL('..', import.meta.url).pathname;", `const root=${JSON.stringify(root)};`)
  .replace("readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8')",
    `readFileSync(${JSON.stringify(root + 'src/world/collision.js')},'utf8')`);
await import('data:text/javascript;base64,' + Buffer.from(script).toString('base64'));
const oldDragon = execFileSync('git', ['-C', root, 'show', base + ':src/dragon/dragon.js'], { encoding: 'utf8' });
const oldCollision = execFileSync('git', ['-C', root, 'show', base + ':src/world/collision.js'], { encoding: 'utf8' });
const old = await import('data:text/javascript;base64,' + Buffer.from(
  oldCollision.replace("'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64'));
const oldUpdate = new Function('dt', /  update\(dt\) {\n([\s\S]*?)\n  }/.exec(oldDragon)[1]);
function actor(makeCollision) {
  const terrain = new THREE.Mesh(new THREE.PlaneGeometry(100, 100).rotateX(-Math.PI / 2));
  terrain.position.y = 10;
  const collision = makeCollision({ terrain }), rig = new DragonRig(), group = new THREE.Group();
  const flight = new FlightController({ start: new THREE.Vector3(0, 15, 0), collision, ground: () => 10 });
  return { flight, rig, group, _applyPose(dt) {
    const j = rig.pose(flight.controls, flight.t);
    group.position.copy(flight.position); group.quaternion.copy(flight.quaternion);
    Dragon.prototype._supportPose.call(this, j, dt);
  } };
}
const a = actor(old.createCollision), b = actor(createCollision);
for (let i = 0; i < 720; i++) {
  for (const d of [a, b]) {
    if (i === 0) d.flight.perch();
    if (i === 120) d.flight.takeOff();
    if (i === 180) Object.assign(d.flight.input, { manual: true, turn: 1, pitch: -.5, sprint: true });
    if (i === 360) Object.assign(d.flight.input, { manual: true, turn: 0, pitch: 0, sprint: false });
    if (i === 480) d.flight.arrive(new THREE.Vector3(20, 30, 20), 1);
  }
  oldUpdate.call(a, 1 / 120); Dragon.prototype.update.call(b, 1 / 120);
  for (const key of ['position', 'quaternion', 'controls', '_target', 'state', 't', 'speed',
    'heading', 'pitch', 'perched', 'landing', 'arrivalRevision'])
    assert.deepEqual(b.flight[key], a.flight[key], 'default-off exact parity: ' + key + ' step ' + i);
  assert.equal(b._supportBlend, a._supportBlend);
  assert.deepEqual(b.rig.j, a.rig.j);
}
console.log(JSON.stringify({ passed: true, base, defaultControllerPoseSteps: 720 }));
