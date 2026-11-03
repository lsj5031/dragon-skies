import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';

const source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
async function load(text) {
  text = text.replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
    .replace("from './triangle-contact.js'", `from ${JSON.stringify(new URL('../src/world/triangle-contact.js', import.meta.url).href)}`);
  return import('data:text/javascript;base64,' + Buffer.from(text + '\nexport {sourceTerrainDepth};').toString('base64'));
}
const {sourceTerrainDepth, createTerrainEnvelope} = await load(source);
const plane = new T.Mesh(new T.PlaneGeometry(100, 100));
plane.rotation.x = -Math.PI / 2;
const ground = createTerrainEnvelope(plane), leaves = [];
function triangle(a, b, c) {
  const center = a.clone().add(b).add(c).multiplyScalar(1 / 3);
  const node = {center, r: Math.max(center.distanceTo(a), center.distanceTo(b), center.distanceTo(c)) + .03};
  node.terrainLeaf = node.r <= .04;
  if (node.terrainLeaf) leaves.push(node);
  else {
    const vertices = [a, b, c], edge = [a.distanceToSquared(b), b.distanceToSquared(c), c.distanceToSquared(a)]
      .reduce((best, v, i, values) => v > values[best] ? i : best, 0);
    const u = vertices[edge], v = vertices[(edge + 1) % 3], w = vertices[(edge + 2) % 3];
    const mid = u.clone().add(v).multiplyScalar(.5);
    node.children = [triangle(u, mid, w), triangle(mid, v, w)];
  }
  return node;
}
const root = triangle(new T.Vector3(-.5, 0, 0), new T.Vector3(.5, 0, 0), new T.Vector3(-.5, 0, .01));
const owner = {tight: root};
leaves.forEach(s => {s.terrainOwner = owner;});
function exhaustive(spheres, matrix, shift) {
  const point = new T.Vector3(), scale = matrix.getMaxScaleOnAxis();
  let depth = 0;
  for (const s of spheres) {
    point.copy(s.center).applyMatrix4(matrix).add(shift);
    depth = Math.max(depth, ground.floor(point, s.r * scale) - point.y + .015);
  }
  return depth;
}
let cases = 0, floorCalls = 0;
const query = {mayReach: ground.mayReach, floor(...args) {floorCalls++; return ground.floor(...args);}};
for (const matrix of [new T.Matrix4(), new T.Matrix4().set(1,.3,0,0, .5,1,.2,0, 0,0,1,0, 0,0,0,1)]) {
  for (const y of [.5, .05, 0, -.1, .5]) {
    const shift = new T.Vector3(0, y, 0);
    assert.equal(sourceTerrainDepth(leaves, matrix, query, shift), exhaustive(leaves, matrix, shift));
    cases++;
  }
}
assert(floorCalls < cases * leaves.length, 'clear ancestry discharges world-leaf depth work');
const shift = new T.Vector3(0, -.1, 0), identity = new T.Matrix4();
const bad = await load(source.replace('return initialTerrainDepth;', 'return 0;')
  .replace('if (!ground.mayReach(', 'if (true || !ground.mayReach('));
assert.notEqual(bad.sourceTerrainDepth(leaves, identity, ground, shift), exhaustive(leaves, identity, shift),
  'all-clear source bound mutant killed');
// Claws may collapse a former branch. Inactive children keep old coordinates,
// but the current frontier contains only their parent.
root.center.set(0, .04, 0); root.r = .03; root.terrainLeaf = true;
const collapsed = [root]; root.terrainOwner = root;
const collapsedDepth = exhaustive(collapsed, identity, new T.Vector3());
assert.equal(sourceTerrainDepth(collapsed, identity, ground, new T.Vector3()), collapsedDepth);
const staleChildren = await load(source.replace('refined && node.terrainLeaf === false', 'refined && !!node.children'));
assert.notEqual(staleChildren.sourceTerrainDepth(collapsed, identity, ground, new T.Vector3()), collapsedDepth,
  'walking inactive claw descendants mutant killed');
console.log(JSON.stringify({pass: true, cases, leaves: leaves.length, floorCalls,
  allClearMutantKilled: true, collapsedClawMutantKilled: true}));
