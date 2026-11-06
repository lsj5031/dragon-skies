import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCollision } from '../src/world/collision.js';
import { FlightController } from '../src/dragon/flight.js';
import { Dragon } from '../src/dragon/dragon.js';
import { DragonRig } from '../src/dragon/anatomy.js';
import { createActions } from '../src/dragon/actions.js';
import { createTour } from '../src/tour.js';

const plane = (y, size = 400) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2));
  m.position.y = y;
  return m;
};
const results = [];
for (const closed of [false, true]) {
  const floor = closed ? new THREE.Mesh(new THREE.BoxGeometry(400, 2, 400)) : plane(22);
  if (closed) floor.position.y = 21;
  const roof = plane(50);
  const collision = createCollision({ terrain: plane(16), sources: [floor, roof] });
  const f = new FlightController({ start: new THREE.Vector3(0, 34, 0), ground: () => 16, collision });
  assert.equal(f.requestLand(), 'landing');
  assert.equal(f.landing.y, 22, 'reachable authored floor, not terrain or overhead roof');
  assert.equal(collision.contactHeight(0, 0, 34), 22);
  assert.equal(collision.contactHeight(0, 0, 19), 16, 'underside is not ground');
  assert.equal(collision.contactHeight(0, 0, 60), 50, 'roof is reachable from above');
  assert.equal(collision.contactHeight(201, 0, 34), -Infinity, 'finite edge has no phantom support');
  assert.equal(collision.contactHeight(199, 0, 34), 22);
  for (let i = 0; i < 120 * 12 && !f.perched; i++) f.update(1 / 120);
  assert(f.perched, 'bounded natural approach reaches perch');
  const rig = new DragonRig(), group = new THREE.Group(), dragon = { flight: f, group };
  for (let i = 0; i < 120 * 2; i++) {
    f.update(1 / 120);
    group.quaternion.copy(f.quaternion);
    group.position.copy(f.position).sub(new THREE.Vector3(0, .1, .92).applyQuaternion(f.quaternion));
    Dragon.prototype._supportPose.call(dragon, rig.pose(f.controls, f.t), 1 / 120);
  }
  const paws = rig.j.legs.map(leg => leg.joints[3].clone().applyMatrix4(group.matrixWorld));
  assert(paws.every(p => p.y - 22 >= -.005 && p.y - 22 < .12),
    'loaded paws reach real support instead of inheriting airborne root clearance');
  assert(!collision.insideAbove(f.position));
  assert.equal(f.perchY, 22);
  const before = f.position.clone();
  const instance = { flight: f, group, headGroup: new THREE.Group() };
  const actions = createActions({ dragon: instance, scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(), ground: () => 16 });
  actions.press('grab');
  assert(f.perched, 'G grab does not take over the controller');
  const playerInput = { turn: 0, pitch: 0, sprint: false, manual: false };
  const tour = createTour({ dragon: instance, map: { heightAt: () => 16 },
    places: [{ x: 100, z: 100, r: 60 }], playerInput, actions });
  assert(tour.start('coastal'), 'V coastal tour can start from natural perch');
  assert(!f.perched && !f.landing);
  assert.equal(f.input, tour.input);
  actions.press('grab');
  assert.equal(f.input, tour.input, 'G keeps the active tour input writer');
  tour.stop();
  assert.equal(f.input, playerInput);
  assert.equal(f.position.distanceTo(before), 0, 'takeoff is continuous');
  f.arrive(new THREE.Vector3(0, 60, 0), 1);
  assert(!f.perched && !f.landing);
  assert.equal(f._groundAt(0, 0), 50, 'arrival has no stale floor');
  results.push({ closed, landingHeight: 22, clearance: before.y - 22 });
}
// An actual downward-wound ceiling is never walkable, even when below the body.
const ceiling = plane(22);
ceiling.rotation.z = Math.PI;
const underside = createCollision({ terrain: plane(16), sources: [ceiling] });
assert.equal(underside.contactHeight(0, 0, 34), 16);
const terrain = new FlightController({ start: new THREE.Vector3(0, 28, 0),
  ground: () => 16, collision: createCollision({ terrain: plane(16) }) });
assert.equal(terrain.requestLand(), 'landing');
assert(Math.abs(terrain.landing.y - 16) < 1e-10);
assert.equal(terrain.requestLand(), 'cancelled', 'second E cancels without moving');

// B2308 supplied these controller scalars, not its collision/pose history.
// Both worlds below are SYNTHETIC, not a replay of that native landing.
// The downward face is solid from either side but is not a walkable support.
const retained = { position: [23.813033717661984, 62.50120471900825, 593.4204042322042],
  heading: 9.700278398066473, pitch: .19108134356568282,
  roll: .1807509735802412, speed: 11.648898090316711,
  time: 69.21166666666882, ground: 9.803661360515317,
  target: [17.284348844114795, 570.3254637944824] };
const landingCases = [];
for (const obstructed of [false, true]) {
  const barrier = plane(retained.ground + 3, 2000);
  barrier.rotation.z = Math.PI;
  const c = createCollision({ terrain: plane(retained.ground, 2000),
    sources: obstructed ? [barrier] : [], radius: 3.4, iterations: 12 });
  const f = new FlightController({ start: new THREE.Vector3(...retained.position),
    heading: retained.heading, ground: () => retained.ground, collision: c });
  Object.assign(f, { t: retained.time, pitch: retained.pitch,
    roll: retained.roll, speed: retained.speed });
  assert.equal(f.finiteSupportLanding, false);
  assert.equal(f.requestLand(), 'landing');
  assert(Math.hypot(f.landing.x - retained.target[0], f.landing.z - retained.target[1]) < 1e-10,
    'real requestLand selects the retained XZ target on this synthetic flat world');
  assert(Math.abs(f.landing.y - retained.ground) < 1e-10,
    'downward solid is not relabelled as walkable ground');
  let steps = 0;
  while (steps < 2401 && f.landing && !f.perched) { f.update(1 / 120); steps++; }
  const reachedPerch = f.perched;
  if (obstructed) {
    assert(!f.perched, 'a solid-blocked approach must not force perch through the admission gate');
    assert.equal(f.landing, null, 'the existing application timeout cancels the blocked approach');
    assert.equal(f.mode, 'climb');
    assert(f.t - retained.time > 20 && f.t - retained.time < 20.02);
    assert(f.position.y >= retained.ground + 3 + 3.4,
      'the real solid collision radius still excludes the downward face');
  } else {
    assert(f.perched, 'radius3.4 plus .002 does not contradict the unchanged4.8 gate');
    assert(f.t - retained.time < 20, 'high retained initial altitude alone does not require more time');
    const before = f.position.clone(), time = f.t;
    f.takeOff();
    assert.equal(f.position.distanceTo(before), 0);
    assert.equal(f.t, time);
  }
  landingCases.push({ obstructed, steps, elapsed: f.t - retained.time,
    root: f.position.toArray(), heading: f.heading, perched: reachedPerch });
}
console.log(JSON.stringify({ passed: true, results, landingCases,
  scope: 'Synthetic production-path landing diagnostics; B2308 cause and native completion remain unknown' }));
