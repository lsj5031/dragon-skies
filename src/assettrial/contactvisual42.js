import './characterlook41.js';

// Combine the exact existing trials, never the product bootstrap.
if (import.meta.env.DEV) {
  const d = window.__dragon.instance, c = window.__world.collision;
  let restore = null, savedCamera = null, stopTransaction = null, stopAdvance = null;
  const applyPose = d._applyPose;
  const ownedApplyPose = Object.hasOwn(d, '_applyPose');
  const transactionPose = function (...args) { c.beginPose(this); return applyPose.apply(this, args); };
  const state = { enabled: false, accepted: false, advancement: false };
  function setEnabled(enabled) {
    if (Boolean(enabled) === state.enabled) return;
    if (enabled) {
      restore = c.usePosedBodyEnvelope(d.flight);
      c.lastEnvelope = c.protectObject(d.group, d.flight);
      if (new URLSearchParams(location.search).get('advance') === 'contact') {
        try {
          stopTransaction = c.useAcceptedPoseTransaction(d.flight);
          stopAdvance = c.useContactAwareAdvancement(d.flight);
          d._applyPose = transactionPose;
          state.advancement = true;
        } catch (error) {
          stopTransaction?.(); stopTransaction = null;
          restore(); restore = null;
          throw error;
        }
      }
    } else {
      if (d._applyPose === transactionPose) {
        if (ownedApplyPose) d._applyPose = applyPose;
        else delete d._applyPose;
      }
      stopAdvance?.(); stopAdvance = null;
      stopTransaction?.(); stopTransaction = null;
      restore?.(); restore = null;
      state.advancement = false;
    }
    state.enabled = Boolean(enabled);
  }
  // A paused, camera-only inspection view. No pose, root, asset or light edits.
  // Flight and natural landing keep the original framing39 rig.
  function perchView(offset = [8, .7, 4.8]) {
    if (!d.flight.perched) throw Error('Natural E perch required');
    const { THREE: T, camera, camRig } = window.__three;
    savedCamera ??= { p: camera.position.toArray(), q: camera.quaternion.toArray(),
      fov: camera.fov, mode: camRig.mode };
    const focus = new T.Box3().setFromObject(d.group, true).getCenter(new T.Vector3());
    const position = new T.Vector3(...offset).applyQuaternion(d.flight.quaternion).add(d.flight.position);
    const floor = c.contactHeight(position.x, position.z, d.flight.position.y);
    if (Number.isFinite(floor)) position.y = Math.max(position.y, floor + .3);
    camera.fov = 45; camera.updateProjectionMatrix();
    window.__cam(position.toArray(), focus.toArray());
    return { cameraOnly: true, floor, position: position.toArray(), focus: focus.toArray() };
  }
  function restoreView() {
    if (!savedCamera) return;
    const { camera, camRig } = window.__three;
    camera.position.fromArray(savedCamera.p); camera.quaternion.fromArray(savedCamera.q);
    camera.fov = savedCamera.fov; camera.updateProjectionMatrix();
    camRig.mode = savedCamera.mode; savedCamera = null;
  }
  window.__contactvisual42 = { state, setEnabled, perchView, restoreView,
    dispose() { restoreView(); setEnabled(false); } };
  setEnabled(new URLSearchParams(location.search).get('contact') === 'posed');
  window.__contactvisual42Ready = true;
  import.meta.hot?.dispose(() => window.__contactvisual42.dispose());
}
