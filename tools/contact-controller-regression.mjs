import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Dragon } from '../src/dragon/dragon.js';
import { DragonRig } from '../src/dragon/anatomy.js';
import { FlightController } from '../src/dragon/flight.js';
import { createCollision } from '../src/world/collision.js';

// Real indexed support triangles, not the controller's analytic terrain query.
const results = [];
for (const hz of [120, 60]) for (const slope of [0, 0.18]) {
  const geometry = new THREE.PlaneGeometry(100, 100).rotateX(-Math.PI / 2);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, 10 + slope * p.getZ(i));
  const collision = createCollision({ terrain: new THREE.Mesh(geometry) });
  const f = new FlightController({
    start: new THREE.Vector3(0, 14, 0), ground: () => 10, collision,
  });
  const rig = new DragonRig(), group = new THREE.Group();
  const dragon = { flight: f, group };
  const pivot = new THREE.Vector3(0, 0.1, 0.92);
  f.perch();
  let joints;
  for (let i = 0; i < hz * 5; i++) {
    f.update(1 / hz);
    joints = rig.pose(f.controls, f.t);
    group.quaternion.copy(f.quaternion);
    group.position.copy(f.position).sub(pivot.clone().applyQuaternion(f.quaternion));
    Dragon.prototype._supportPose.call(dragon, joints, 1 / hz);
  }
  const gaps = joints.legs.map(leg => {
    const paw = leg.joints[3].clone().applyMatrix4(group.matrixWorld);
    return paw.y - (10 + slope * paw.z);
  });
  assert(gaps.every(g => g >= 0 && g < 0.06), 'all four posed paws reach the support plane');
  for (let i = 0; i < 4; i++) {
    const leg = joints.legs[i].joints;
    assert(Math.abs(leg[0].distanceTo(leg[1]) - (i < 2 ? 0.3 : 0.48)) < 1e-5);
    assert(Math.abs(leg[1].distanceTo(leg[2]) - (i < 2 ? 0.27 : 0.44)) < 1e-5);
    assert(Math.abs(leg[2].distanceTo(leg[3]) - (i < 2 ? 0.18 : 0.25)) < 1e-5);
  }
  const position = f.position.clone(), time = f.t;
  f.takeOff();
  assert.equal(f.position.distanceTo(position), 0, 'takeoff never raises the root instantaneously');
  assert.equal(f.t, time, 'takeoff never advances time');
  f.landing = { x: 0, z: 24, y: 10, t: 0 };
  assert.equal(f.requestLand(), 'cancelled');
  assert.equal(f.position.distanceTo(position), 0);
  assert.equal(f.t, time);
  results.push({ hz, slope, gaps });
}
console.log(JSON.stringify({ passed: true, results }));
