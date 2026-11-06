import * as THREE from 'three';
import { DragonRig } from './dragon/anatomy.js';

const UP = new THREE.Vector3(0, 1, 0);
// A side/rear view separates the face from the spine. Occluders can choose
// either shoulder; this preference is not a forced final camera direction.
const SHOULDER = -0.65;

// Read-only continuation of the controller's own movement/intent contract.
// Never call the live collision resolver: it owns mutable contact diagnostics.
export function forecastFlight(flight, seconds = 3, takeoff = false) {
  const future = Object.create(Object.getPrototypeOf(flight));
  for (const [key, value] of Object.entries(flight)) {
    future[key] = value?.clone ? value.clone() :
      value && typeof value === 'object' ? { ...value } : value;
  }
  future.collision = null;
  if (takeoff && future.perched) future.takeOff();
  for (let t = 0; t < seconds; t += 1 / 30) {
    if (Number.isFinite(future.input.held)) future.input.held += 1 / 30;
    future.update(1 / 30);
  }
  return future;
}

/** Retreat along the current view, preserving the complete posed envelope. */
export function fitCamera(camera, look, focus, corners, landingDistance, roll = 0) {
  camera.lookAt(look);
  camera.rotateZ(roll);
  camera.updateMatrixWorld(true);
  const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * 0.88;
  const tanX = tanY * camera.aspect;
  let retreat = 0;
  for (const corner of corners) {
    const p = corner.clone().applyMatrix4(camera.matrixWorldInverse);
    retreat = Math.max(retreat, Math.abs(p.x) / tanX + p.z,
      Math.abs(p.y) / tanY + p.z, p.z + camera.near + 0.8);
  }
  const back = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
  const relative = camera.position.clone().sub(focus);
  if (relative.lengthSq() < landingDistance * landingDistance) {
    const along = relative.dot(back);
    retreat = Math.max(retreat, -along + Math.sqrt(along * along +
      landingDistance * landingDistance - relative.lengthSq()));
  }
  camera.position.addScaledVector(back, retreat);
}

/** Visibility chooses a shoulder, never changes scenery or the flight envelope. */
export function createCameraReadability() {
  const ray = new THREE.Raycaster();
  const probe = new THREE.PerspectiveCamera();
  const forecastRig = new DragonRig();
  let yaw = SHOULDER, targetYaw = SHOULDER, elevation = 0.18, targetElevation = 0.18, countdown = 0;
  return {
    reset() { yaw = targetYaw = SHOULDER; elevation = targetElevation = 0.18; countdown = 0; },
    offset(dt, { camera, focus, center, corners, subjects, scenery, collision, offset, landingDistance, flight, pivot }) {
      const radius = offset.length();
      const horizontal = offset.clone(); horizontal.y = 0; horizontal.normalize();
      const direction = (angle, height) => horizontal.clone().applyAxisAngle(UP, angle)
        .addScaledVector(UP, height).normalize().multiplyScalar(radius);
      countdown -= dt;
      if (countdown <= 0) {
        countdown = 0.25;
        probe.copy(camera);
        const previousYaw = targetYaw;
        // Reserve a launch corridor while perched, before the E action. The
        // cloned takeOff contract predicts only the camera, never player input.
        const futures = flight && !flight.landing ? [0.75, 1.5, 2.25].map(seconds => {
          const future = forecastFlight(flight, seconds, flight.perched);
          const travel = future.position.clone().sub(focus);
          const turn = future.heading - flight.heading;
          const ahead = point => point.clone().sub(focus).applyAxisAngle(UP, turn).add(focus).add(travel);
          const futureFocus = focus.clone().add(travel);
          const joints = forecastRig.pose(future.controls, future.t);
          const world = point => point.clone().sub(pivot).applyQuaternion(future.quaternion).add(future.position);
          const futureSubjects = [world(joints.head.pos), world(joints.body[0]), futureFocus];
          for (const wing of joints.wings) {
            for (const rib of wing.ribPoints) {
              futureSubjects.push(world(rib[Math.floor(rib.length / 2)]), world(rib.at(-1)));
            }
          }
          const box = new THREE.Box3().setFromPoints([...corners.map(ahead), ...futureSubjects]);
          const futureCorners = [];
          for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y])
            for (const z of [box.min.z, box.max.z]) futureCorners.push(new THREE.Vector3(x, y, z));
          return { focus: futureFocus, center: box.getCenter(new THREE.Vector3()), corners: futureCorners, subjects: futureSubjects, turn };
        }) : [];
        const score = (angle, height) => {
          probe.position.copy(focus).add(direction(angle, height));
          fitCamera(probe, center, focus, corners, landingDistance);
          const fitted = probe.position.clone();
          collision.clipCamera(focus, probe.position);
          // A clipped candidate cannot purchase visibility by losing framing.
          if (fitted.distanceToSquared(probe.position) > 1e-8) return Infinity;
          let blocked = 0;
          for (let i = 0; i < subjects.length; i++) {
            const delta = subjects[i].clone().sub(probe.position);
            ray.far = delta.length() - 0.02;
            ray.set(probe.position, delta.normalize());
            if (ray.intersectObjects(scenery, true).length) blocked += i < 3 || i >= 5 ? 4 : 1;
          }
          let futureBlocked = 0;
          for (const future of futures) {
            probe.position.copy(future.focus).add(direction(angle, height).applyAxisAngle(UP, future.turn));
            fitCamera(probe, future.center, future.focus, future.corners, landingDistance);
            const fittedFuture = probe.position.clone();
            collision.clipCamera(future.focus, probe.position);
            if (fittedFuture.distanceToSquared(probe.position) > 1e-8) return Infinity;
            let count = 0;
            for (const point of future.subjects) {
              const delta = point.clone().sub(probe.position);
              ray.far = delta.length() - 0.02;
              ray.set(probe.position, delta.normalize());
              if (ray.intersectObjects(scenery, true).length) count += 4;
            }
            futureBlocked = Math.max(futureBlocked, count);
          }
          blocked += futureBlocked;
          // Hysteresis prevents equal-cost shoulders from swapping each tick.
          return blocked + Math.abs(angle - previousYaw) * 0.1 + Math.abs(angle - SHOULDER);
        };
        let best = score(targetYaw, targetElevation);
        for (const angle of [0, -0.65, 0.65, -1.3, 1.3]) {
          if (best === 0) break;
          for (const height of [0.18, 0.45]) {
            const cost = score(angle, height);
            if (cost + 0.2 < best) {
              best = cost; targetYaw = angle; targetElevation = height;
            }
          }
        }
      }
      yaw += THREE.MathUtils.clamp(targetYaw - yaw, -0.75 * dt, 0.75 * dt);
      elevation += THREE.MathUtils.clamp(targetElevation - elevation, -0.25 * dt, 0.25 * dt);
      return direction(yaw, elevation);
    },
  };
}
