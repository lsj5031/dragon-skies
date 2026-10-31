import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCollision } from '../src/world/collision.js';
import { FlightController } from '../src/dragon/flight.js';
import { Dragon } from '../src/dragon/dragon.js';
import { DragonRig } from '../src/dragon/anatomy.js';

const plane = (y, size) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2));
  mesh.position.y = y;
  return mesh;
};
const results = [];
for (const closed of [false, true]) {
  const floor = closed ? new THREE.Mesh(new THREE.BoxGeometry(200, 2, 200)) : plane(22, 200);
  if (closed) floor.position.y = 21;
  const roof = plane(50, 200), terrain = plane(16, 1000);
  const collision = createCollision({ terrain, sources: [floor, roof] });
  assert.equal(collision.radius, 3.4);
  const f = new FlightController({ start: new THREE.Vector3(0, 34, 0), ground: () => 16, collision });
  assert.equal(f.requestLand(), 'landing');
  assert.equal(f.landing.y, 22, 'overhead roof is not the floor');
  for (let i = 0; i < 1440 && !f.perched; i++) f.update(1 / 120);
  assert(f.perched);
  const rig = new DragonRig(), group = new THREE.Group(), dragon = { flight: f, group };
  let joints;
  for (let i = 0; i < 600; i++) {
    f.update(1 / 120);
    joints = rig.pose(f.controls, f.t);
    group.quaternion.copy(f.quaternion);
    group.position.copy(f.position).sub(new THREE.Vector3(0, .1, .92).applyQuaternion(f.quaternion));
    Dragon.prototype._supportPose.call(dragon, joints, 1 / 120);
  }
  const gaps = joints.legs.map(leg => leg.joints[3].clone().applyMatrix4(group.matrixWorld).y - 22);
  assert(collision.nearest(f.position, 256) >= 3.39);
  assert(gaps.every(g => g > 2), 'diagnostic: unchanged body sphere prevents this small rig reaching a solid floor');
  const perched = f.position.clone(), blend = dragon._supportBlend;
  f.takeOff();
  assert.deepEqual(f.position.toArray(), perched.toArray());
  f.update(1 / 120);
  group.quaternion.copy(f.quaternion);
  group.position.copy(f.position).sub(new THREE.Vector3(0, .1, .92).applyQuaternion(f.quaternion));
  Dragon.prototype._supportPose.call(dragon, rig.pose(f.controls, f.t), 1 / 120);
  assert(dragon._supportBlend > 0 && dragon._supportBlend < blend, 'ordinary takeoff releases support smoothly');
  f.arrive(new THREE.Vector3(99, 25.402, 0), Math.PI / 2);
  Dragon.prototype._supportPose.call(dragon, rig.pose(f.controls, f.t), 0);
  assert.equal(dragon._supportBlend, 0, 'arrival clears pose history');
  assert.equal(f._groundAt(99, 0), 22);
  f.arrive(new THREE.Vector3(101, 25.402, 0), Math.PI / 2);
  assert.equal(f._groundAt(101, 0), 16, 'finite edge transitions to terrain without stale support');
  f.arrive(new THREE.Vector3(0, 62, 0), 0);
  assert.equal(f._groundAt(0, 0), 50, 'roof is reachable only from above');
  f.arrive(new THREE.Vector3(0, 22, 0), 0);
  assert.equal(f._groundAt(0, 0), 22, 'on-floor query is inclusive');
  collision.resolve(f, 1 / 120);
  assert(collision.nearest(f.position, 256) >= 3.39);
  assert(!collision.insideAbove(f.position));
  results.push({ closed, bodyClearance: perched.y - 22, posedPawGaps: gaps,
    transition: { before: 22, after: 16 }, onFloorResolved: f.position.toArray() });
}
const ceiling = plane(22, 200);
ceiling.rotation.z = Math.PI;
const collision = createCollision({ terrain: plane(16, 1000), sources: [ceiling] });
assert.equal(collision.contactHeight(0, 0, 34), 16, 'downward ceiling never supports');
console.log(JSON.stringify({ passed: true, groundedPose: 'OPEN: measured solid-floor paw gap exceeds 2m', results,
  scope: 'bounded fixture transitions and pose diagnosis, not continuous global collision proof' }));
