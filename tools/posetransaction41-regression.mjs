import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCollision } from '../src/world/collision.js';

const wall = new THREE.Mesh(new THREE.BoxGeometry(.08, 30, 30));
const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100).rotateX(-Math.PI / 2));
const roof = floor.clone(); roof.position.y = 8;
const results = [];
function fixture(sources = [wall], start = [-6, 4, 0]) {
  const c = createCollision({ sources }), group = new THREE.Group();
  for (const [name, size, position] of [
    ['body', [1.2, .8, 2], [0, 0, 0]], ['head', [.8, .7, 1], [0, .4, 1.4]],
    ['keel', [.6, .3, .8], [0, -.5, 0]],
    ...[-1, 1].flatMap((x, s) => [-1, 1].map((z, e) =>
      ['leg' + (s * 2 + e), [.15, .5, .15], [x * .4, -.8, z * .6]])),
  ]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size));
    mesh.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    mesh.position.set(...position); mesh.name = name; group.add(mesh);
  }
  const f = { position: new THREE.Vector3(...start), state: {}, t: 0, controls: { headYaw: 0 },
    speed: 34, verticalSpeed: 0, pitch: 0, targetAlt: start[1], arrivalRevision: 0 };
  group.position.copy(f.position);
  const d = { flight: f, group, _supportBlend: .5, _supportArrivalRevision: 0,
    rig: { j: { head: { pos: new THREE.Vector3(1, 2, 3) }, jaw: .12 }, neckPitchSum: .2 },
    wings: [{ mem: { _prev: new Float32Array([1, 2, 3]), _cur: new Float32Array([4, 5, 6]),
      _lagOrigin: new THREE.Vector3(7, 8, 9), _hingeReady: true,
      _palette: [new THREE.Color('red')] } }] };
  c.beginStep(f); c.protectObject(group, f);
  c.usePosedBodyEnvelope(f); c.protectObject(group, f);
  return { c, d, f, group, head: group.getObjectByName('head') };
}
// Independent signed planar witnesses. No nearest(), cover query or solver
// contact is used to decide which side the rendered surface occupies.
function bounds(group) {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3(), v = new THREE.Vector3();
  group.traverseVisible(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  });
  return { min: box.min.toArray(), max: box.max.toArray() };
}
for (const enabled of [false, true]) {
  const { c, d, f, group, head } = fixture();
  const stop = enabled ? c.useAcceptedPoseTransaction(f) : () => {};
  const oldHead = head.position.clone(), oldGeometry = head.geometry.attributes.position.array.slice();
  const oldRoot = f.position.clone();
  c.beginStep(f);
  f.position.z += .2; // legal root travel must survive independent pose rejection
  f.t += .5; f.controls.headYaw = 1;
  c.beginPose(d);
  group.position.copy(f.position);
  head.position.x += 12;
  const p = head.geometry.attributes.position;
  p.setY(0, p.getY(0) + .1); p.needsUpdate = true;
  d.wings[0].mem._prev.fill(999); d.wings[0].mem._cur.fill(888);
  d.wings[0].mem._lagOrigin.set(100, 200, 300);
  d.wings[0].mem._palette[0].set('blue');
  d._supportBlend = 1; d.rig.j.head.pos.set(20, 30, 40); d.rig.j.jaw = 1;
  const envelope = c.protectObject(group, f), physical = bounds(group);
  if (enabled) {
    assert(envelope.poseRejected && envelope.accepted && !envelope.recovering);
    assert(envelope.candidate.solidSweepBlocked);
    assert(physical.max[0] < -.04, 'entire accepted rendered actor stays on original side');
    assert.deepEqual(head.position.toArray(), oldHead.toArray());
    assert.deepEqual(p.array, oldGeometry);
    assert.deepEqual([...d.wings[0].mem._prev], [1, 2, 3]);
    assert.deepEqual([...d.wings[0].mem._cur], [4, 5, 6]);
    assert.deepEqual(d.wings[0].mem._lagOrigin.toArray(), [7, 8, 9]);
    assert.equal(d.wings[0].mem._palette[0].getHexString(), 'ff0000');
    assert.equal(d._supportBlend, .5);
    assert.deepEqual(d.rig.j.head.pos.toArray(), [1, 2, 3]);
    assert.equal(d.rig.j.jaw, .12);
    assert.equal(f.position.z, oldRoot.z + .2);
    assert.equal(f.t, .5); assert.equal(f.controls.headYaw, 1);
    const next = c.protectObject(group, f);
    assert(!next.solidSweepBlocked && !next.recovering && next.accepted,
      'rejected candidate must not poison the committed collision history');
    stop();
    c.beginPose(d); head.position.x += 12;
    assert(c.protectObject(group, f).solidSweepBlocked, 'restore actually disables rollback');
  } else {
    assert(envelope.solidSweepBlocked && envelope.recovering);
    assert(physical.max[0] > .04, 'disabled rollback leaves rendered head across wall');
    // Head crosses the actual 80mm wall between clear endpoint poses.
    const headMinBefore = oldRoot.x + oldHead.x - .4, headMinAfter = physical.max[0] - .8;
    assert(headMinBefore < -.04 && headMinAfter > .04);
  }
  results.push({ name: 'independent animated head', enabled, envelope, physical });
}
for (const [name, sources, start, end, witness] of [
  ['fast thinwall', [wall], [-6, 4, 0], [6, 4, 0], b => b.max[0] < -.04],
  ['downward', [floor], [0, 5, 0], [0, -10, 0], b => b.min[1] > 0],
  ['grazing', [wall], [-3, 4, -5], [-3, 4, 5], b => b.max[0] < -.04],
  ['500ms spike', [wall], [-8, 4, 0], [9, 4, 0], b => b.max[0] < -.04],
  ['openroof', [floor, roof], [0, 4, 0], [2, 4, 0], b => b.min[1] > 0 && b.max[1] < 8],
  ['roof underside', [roof], [0, 4, 0], [0, 12, 0], b => b.max[1] < 8],
]) {
  const { c, d, f, group } = fixture(sources, start);
  c.useAcceptedPoseTransaction(f); c.beginStep(f); f.position.set(...end);
  c.resolve(f, .5); c.beginPose(d); group.position.copy(f.position);
  const envelope = c.protectObject(group, f), physical = bounds(group);
  assert(envelope.accepted && !envelope.recovering, name);
  assert(witness(physical), name + ' independent physical surface witness');
  if (name === 'grazing' || name === 'openroof') assert(Math.abs(f.position.z - end[2]) < 1e-9);
  results.push({ name, envelope, physical, root: f.position.toArray() });
}
// Discontinuous arrival invalidates the old accepted history rather than
// moving a stale pose from the previous destination into the new one.
{
  const { c, d, f, group } = fixture();
  c.useAcceptedPoseTransaction(f); f.arrivalRevision++; // same-position arrival also resets pose history
  c.beginStep(f); c.beginPose(d); group.position.copy(f.position);
  const first = c.protectObject(group, f);
  assert(!first.poseRejected);
  assert.equal(f.arrivalRevision, 1);
  results.push({ name: 'arrival invalidates history', envelope: first });
}
{
  const { c, d, f, group } = fixture([floor], [0, -1, 0]);
  c.useAcceptedPoseTransaction(f);
  c.beginStep(f); c.beginPose(d);
  const result = c.protectObject(group, f);
  assert.equal(result.accepted, !result.recovering, 'embedded recovery is not self-awarded acceptance');
  assert(Number.isFinite(f.position.y));
  results.push({ name: 'embedded recovery classification', envelope: result });
}
console.log(JSON.stringify({ passed: true, cases: results }, null, 2));
