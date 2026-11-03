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
console.log(JSON.stringify({ passed: true, results }));
