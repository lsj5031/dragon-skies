import { Vector3 } from 'three';
import { resample, smoothstep } from '../dragon/util.js';

/** DEV-only, per-instance folded hand. Leaves the inherited arm and hinge intact. */
export function createCompactFoldTrial(dragon) {
  const rig = dragon.rig, original = rig._poseWing;
  const owned = Object.hasOwn(rig, '_poseWing');
  const target = new Vector3(), tip = new Vector3(), bend = new Vector3();
  // A narrow accordion along the flank, not a radial spread of fingertips.
  // Alternating depth gives adjacent sheets overlapping lateral projections.
  const tips = [
    [.61, -.34, -2.24], [.66, -.41, -2.19], [.56, -.48, -2.09],
    [.64, -.55, -1.99], [.54, -.62, -1.86],
  ];
  const state = { enabled: false, disposed: false, accepted: false };
  function pose(w, side, controls, time, shoulder, bodyQ) {
    original.call(this, w, side, controls, time, shoulder, bodyQ);
    const blend = smoothstep(.70, .96, controls.wingFold);
    if (!blend) return;
    for (let f = 0; f < 5; f++) {
      const [x, y, z] = tips[f], finger = w.fingers[f];
      tip.set(side * x, y, z).applyQuaternion(bodyQ).add(shoulder);
      bend.set(side * .03, -.14 - .008 * f, .12).applyQuaternion(bodyQ);
      for (let k = 1; k < 4; k++) {
        const u = [0, .36, .72, 1][k];
        target.lerpVectors(w.wrist, tip, u).addScaledVector(bend, Math.sin(Math.PI * u));
        finger[k].lerp(target, blend);
        // Preserve the original separate fan/arm material domains, without
        // adding rounded contact a second time at the blend boundary.
        const d = target.subVectors(finger[k], w.wrist).dot(w.hingeNormal);
        finger[k].addScaledVector(w.hingeNormal, Math.max(0, -d));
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
