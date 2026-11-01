import { Vector3 } from 'three';
import { resample, smoothstep } from '../dragon/util.js';

/** DEV entry only. Owns one rig method, never a prototype or the controller. */
export function createFoldSilhouetteTrial(dragon) {
  const rig = dragon.rig, original = rig._poseWing;
  const owned = Object.hasOwn(rig, '_poseWing');
  const target = new Vector3(), delta = new Vector3();
  const tips = [
    [1.02, .18, -1.45], [1.25, .02, -1.85], [1.30, -.18, -2.15],
    [1.12, -.38, -1.94], [.84, -.54, -1.50],
  ];
  const state = { enabled: false, disposed: false, accepted: false };
  function pose(w, side, controls, time, shoulder, bodyQ) {
    original.call(this, w, side, controls, time, shoulder, bodyQ);
    const blend = smoothstep(.70, .96, controls.wingFold);
    if (!blend) return;
    // Keep the existing wrist/hip hinge and two separate material domains.
    // Spread the resting digits in depth AND height, with bent knuckles,
    // instead of compressing all five into parallel straight rods.
    const keepSide = p => {
      const d = delta.subVectors(p, w.wrist).dot(w.hingeNormal);
      // The inherited pose is already in-domain. A second rounded contact
      // would add a finite offset as blend first leaves zero.
      p.addScaledVector(w.hingeNormal, Math.max(0, -d));
    };
    for (let f = 0; f < 5; f++) {
      const [x, y, z] = tips[f], finger = w.fingers[f];
      target.set(side * x, y, z).applyQuaternion(bodyQ).add(shoulder);
      for (let k = 1; k < 4; k++) {
        const u = [0, .36, .72, 1][k];
        delta.copy(target).sub(finger[3]).multiplyScalar(u * blend);
        finger[k].add(delta);
        finger[k].addScaledVector(w.hingeNormal, Math.sin(Math.PI * u) * .18 * blend);
        keepSide(finger[k]);
      }
      resample(finger, w.ribPoints[f].length, w.ribPoints[f]);
    }
  }
  function setEnabled(enabled) {
    if (state.disposed) return;
    enabled = Boolean(enabled);
    if (enabled === state.enabled) return;
    if (enabled) {
      if (rig._poseWing !== original) throw Error('Fold pose rig already owned');
      rig._poseWing = pose;
    } else if (rig._poseWing === pose) {
      if (owned) rig._poseWing = original;
      else delete rig._poseWing;
    }
    state.enabled = enabled;
  }
  return { state, setEnabled, dispose() {
    if (state.disposed) return;
    setEnabled(false);
    state.disposed = true;
  } };
}
