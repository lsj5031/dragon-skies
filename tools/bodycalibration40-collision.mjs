import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCollision } from '../src/world/collision.js';

const results = [];
function actor() {
  const group = new THREE.Group();
  for (const [name, size, position] of [
    ['body', [1.2, .8, 2], [0, 0, 0]],
    ['head', [.8, .7, 1], [0, .4, 1.4]],
    ['keel', [.6, .3, .8], [0, -.5, 0]],
    ...[-1, 1].flatMap((x, side) => [-1, 1].map((z, end) =>
      ['leg' + (side * 2 + end), [.15, .5, .15], [x * .4, -.8, z * .6]])),
  ]) {
    const geometry = new THREE.BoxGeometry(...size);
    geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    const mesh = new THREE.Mesh(geometry);
    mesh.name = name; mesh.position.set(...position); group.add(mesh);
  }
  return group;
}
const wall = new THREE.Mesh(new THREE.BoxGeometry(.08, 30, 30));
const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100).rotateX(-Math.PI / 2));
const roof = floor.clone(); roof.position.y = 8;

// Independent triangle-distance witness, not collision.nearest or its covers.
function triangleDistance(group, source) {
  group.updateMatrixWorld(true); source.updateMatrixWorld(true);
  const triangles = [], p = source.geometry.attributes.position, idx = source.geometry.index;
  for (let i = 0; i < (idx?.count ?? p.count); i += 3)
    triangles.push(new THREE.Triangle(...[0, 1, 2].map(j => new THREE.Vector3()
      .fromBufferAttribute(p, idx ? idx.getX(i + j) : i + j).applyMatrix4(source.matrixWorld))));
  const q = new THREE.Vector3(), v = new THREE.Vector3();
  let minimum = Infinity;
  group.traverseVisible(o => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      for (const t of triangles) minimum = Math.min(minimum, t.closestPointToPoint(v, q).distanceTo(v));
    }
  });
  return minimum;
}
function run(name, sources, start, proposed, assertion) {
  const c = createCollision({ sources }), g = actor();
  const f = { position: new THREE.Vector3(...start), speed: 34, heading: 0,
    pitch: 0, verticalSpeed: -34, targetAlt: start[1], state: {} };
  g.position.copy(f.position); c.beginStep(f); c.protectObject(g, f);
  const restore = c.usePosedBodyEnvelope(f); c.protectObject(g, f);
  const before = f.position.clone();
  c.beginStep(f); f.position.set(...proposed);
  c.resolve(f, 1 / 120);
  g.position.copy(f.position);
  const envelope = c.protectObject(g, f);
  const distances = sources.map(s => triangleDistance(g, s));
  assert(distances.every(d => d >= .029), name + ': independent rendered-vertex distance');
  assertion({ c, g, f, before });
  assert(!envelope.recovering, name + ': no hidden recovery');
  results.push({ name, before: before.toArray(), proposed, accepted: f.position.toArray(), distances });
  restore();
}
run('fast thin wall', [wall], [-6, 4, 0], [6, 4, 0], ({ f }) => assert(f.position.x < -1));
run('downward floor', [floor], [0, 5, 0], [0, -10, 0], ({ f }) => assert(f.position.y > 1));
run('grazing wall', [wall], [-1.2, 4, -5], [-1.2, 4, 5], ({ f }) => assert(f.position.x < 0));
run('500ms frame spike translation', [wall], [-8, 4, 0], [9, 4, 0], ({ f }) => assert(f.position.x < -1));
run('open roof air not containment', [floor, roof], [0, 4, 0], [2, 4, 0], ({ c, f }) => {
  assert(!c.insideAbove(f.position)); assert(Math.abs(f.position.x - 2) < 1e-8);
});
run('upward roof underside', [roof], [0, 4, 0], [0, 12, 0], ({ f }) => assert(f.position.y < 7));

// A deliberately unprotected crossing has clear endpoints but intersects the
// thin wall midway. The independent witness must reject this negative control.
const negative = actor(); negative.position.set(0, 4, 0);
assert(triangleDistance(negative, wall) < .6);
let negativeCrossing = false;
for (let i = 0; i <= 120; i++) {
  negative.position.x = -6 + 12 * i / 120;
  if (triangleDistance(negative, wall) < .029) negativeCrossing = true;
}
assert(negativeCrossing, 'disabled resolver negative is detected between clear endpoints');
// Exact owned boundary: a posed mesh can cross a thin wall independently of
// root translation. Current-pose pushout cannot rewind that animation. Reject
// the sweep explicitly instead of claiming endpoint clearance as protection.
const animated = actor(), ac = createCollision({ sources: [wall] });
const af = { position: new THREE.Vector3(-6, 4, 0), state: {}, speed: 20,
  verticalSpeed: 0, pitch: 0, targetAlt: 4 };
animated.position.copy(af.position); ac.beginStep(af); ac.protectObject(animated, af);
ac.usePosedBodyEnvelope(af); ac.protectObject(animated, af);
animated.getObjectByName('head').position.x += 12;
const rejectedAnimation = ac.protectObject(animated, af);
assert(rejectedAnimation.solidSweepBlocked && rejectedAnimation.recovering);
assert.equal(rejectedAnimation.rejectedSweeps, 1);
console.log(JSON.stringify({ passed: true, cases: results, negativeCrossing, rejectedAnimation }));
