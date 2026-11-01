import { Vector3 } from 'three';
import { resample, smoothstep } from '../dragon/util.js';
import { createReferenceWingPose } from './wingreference49-pose.js';

/** DEV-only, per-instance folded hand. Leaves the inherited arm and hinge intact. */
export function createCompactFoldTrial(dragon, { membraneFold = false, fullWingFold = false } = {}) {
  if (membraneFold && fullWingFold) throw Error('Choose one folded-wing candidate');
  const referencePose = fullWingFold ? createReferenceWingPose() : null;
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
  // The existing compact owner also owns its cloth, never a second rig patch.
  // Reserve transverse cloth from the live rib length. Folding stores it in
  // a pleat instead of collapsing every web to the distance between two rods.
  const sheets = membraneFold ? dragon.wings.map(w => {
    const sheet = w.mem, descriptor = Object.getOwnPropertyDescriptor(sheet, 'update');
    const update = sheet.update;
    function pleatedUpdate(ribs, options, dt) {
      update.call(this, ribs, options, dt);
      const fold = smoothstep(.70, .96, dragon.controls.wingFold);
      if (!fold) return;
      const p = this.geometry.attributes.position;
      for (let panel = 0; panel < this.ribs - 1; panel++) {
        const a = ribs[panel], b = ribs[panel + 1];
        let length = 0;
        for (let k = 1; k < this.spans; k++)
          length += (a[k].distanceTo(a[k - 1]) + b[k].distanceTo(b[k - 1])) / 2;
        const reserve = length / (this.ribs - 1);
        for (let c = 1; c < this.cols; c++) {
          const across = Math.sin(Math.PI * c / this.cols) ** 2;
          for (let k = 1; k < this.spans - 1; k++) {
            const v = k / (this.spans - 1);
            const cloth = reserve * Math.sin(Math.PI * v) ** 2;
            const chord = a[k].distanceTo(b[k]);
            const depth = Math.sqrt(Math.max(0, cloth * cloth - chord * chord)) / 2;
            const at = (panel * this.cols + c) * this.spans + k;
            const displacement = fold * across * depth;
            p.setXYZ(at, p.getX(at) + options.hinge.hingeNormal.x * displacement,
              p.getY(at) + options.hinge.hingeNormal.y * displacement,
              p.getZ(at) + options.hinge.hingeNormal.z * displacement);
          }
        }
      }
      // Do not feed the pleat into the inherited lag buffer: that would
      // accumulate displacement and make disable/re-enable history-dependent.
      p.needsUpdate = true;
      this.geometry.computeVertexNormals();
      this.geometry.computeBoundingSphere();
    }
    return { sheet, descriptor, update, pleatedUpdate };
  }) : [];
  function pose(w, side, controls, time, shoulder, bodyQ) {
    original.call(this, w, side, controls, time, shoulder, bodyQ);
    const blend = smoothstep(.70, .96, controls.wingFold);
    if (!blend) return;
    if (referencePose) {
      referencePose(w, side, bodyQ, shoulder, blend);
      return;
    }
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
      if (sheets.some(s => s.sheet.update !== s.update)) throw Error('Fold membrane already owned');
      rig._poseWing = pose;
      for (const s of sheets) s.sheet.update = s.pleatedUpdate;
    } else if (rig._poseWing === pose) {
      if (owned) rig._poseWing = original;
      else delete rig._poseWing;
    }
    if (!enabled) for (const s of sheets) if (s.sheet.update === s.pleatedUpdate) {
      if (s.descriptor) Object.defineProperty(s.sheet, 'update', s.descriptor);
      else delete s.sheet.update;
    }
    state.enabled = enabled;
  }
  return { state, setEnabled, dispose() {
    if (state.disposed) return;
    setEnabled(false);
    state.disposed = true;
  } };
}

/** Same compact owner, opt-in geometric cloth experiment. */
export function createMembraneReadTrial(dragon) {
  return createCompactFoldTrial(dragon, { membraneFold: true });
}

export function createWingReferenceTrial(dragon) {
  return createCompactFoldTrial(dragon, { fullWingFold: true });
}
