import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as T from 'three';

const root = new URL('../', import.meta.url).pathname;
const source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
const baseline = execFileSync('git', ['-C', root, 'show', '5ef3f9f:src/world/collision.js'], {encoding: 'utf8'});
async function load(text) {
  text = text.replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
    .replace("from './triangle-contact.js'", `from ${JSON.stringify(new URL('../src/world/triangle-contact.js', import.meta.url).href)}`);
  for (const name of ['floor', 'sweep', 'nearest']) {
    const signature = {floor: '(p, r)', sweep: '(a, ar, b, br)', nearest: '(p, maxDist, support = null)'}[name];
    const before = `const ${name} = ${signature} => {`;
    assert(text.includes(before));
    text = text.replace(before, `${before} globalThis.__coverPruningCounts.${name}++;`);
  }
  return (await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))).createCollision;
}
const stable = value => JSON.parse(JSON.stringify(value, (key, v) =>
  ['ms', 'buildMs', 'solveMs'].includes(key) ? undefined : v));
function run(create) {
  globalThis.__coverPruningCounts = {floor: 0, sweep: 0, nearest: 0};
  const floor = new T.Mesh(new T.BoxGeometry(100, 2, 100)); floor.position.y = -1;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([
    -4, -1.165, 0, 4, -1.165, 0, -4, -1.165, .02,
  ], 3).setUsage(T.DynamicDrawUsage));
  const group = new T.Group(), mesh = new T.Mesh(geometry); mesh.name = 'leading0'; group.add(mesh);
  const f = {position: new T.Vector3(0, 1.2, 0), perched: true, speed: 0,
    verticalSpeed: 0, targetAlt: 1.2, pitch: 0, state: {}};
  const c = create({sources: [floor], terrain: floor}), rows = [];
  for (const y of [1.2, 3.2, 3.2, 3.2]) {
    if (rows.length === 1) globalThis.__coverPruningCounts = {floor: 0, sweep: 0, nearest: 0};
    c.beginStep(f); f.position.y = y; group.position.copy(f.position);
    rows.push(stable({response: c.protectObject(group, f), root: f.position.toArray()}));
  }
  const clearCounts = {...globalThis.__coverPruningCounts};
  c.beginStep(f);
  for (let i = 0; i < 3; i++) geometry.attributes.position.setY(i, -3.28);
  geometry.attributes.position.needsUpdate = true;
  group.position.copy(f.position);
  rows.push(stable({response: c.protectObject(group, f), root: f.position.toArray()}));
  return {rows, clearCounts};
}
function ridge(create) {
  globalThis.__coverPruningCounts = {floor: 0, sweep: 0, nearest: 0};
  const terrainGeometry = new T.BufferGeometry().setFromPoints([
    new T.Vector3(-.1, 4, -10), new T.Vector3(.1, 4, -10), new T.Vector3(0, 4, 10),
  ]);
  const group = new T.Group(), geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([-.01, 0, 0, .01, 0, 0, 0, .01, 0], 3)
    .setUsage(T.DynamicDrawUsage));
  group.add(new T.Mesh(geometry));
  const f = {position: new T.Vector3(-24, 4, 0), perched: true, speed: 0,
    verticalSpeed: 0, targetAlt: 4, pitch: 0, state: {}};
  const c = create({terrain: new T.Mesh(terrainGeometry)});
  group.position.copy(f.position); c.beginStep(f); c.protectObject(group, f);
  c.beginStep(f); f.position.x = 24; group.position.copy(f.position);
  return stable({response: c.protectObject(group, f), root: f.position.toArray()});
}
const before = await load(baseline), after = await load(source);
const a = run(before), b = run(after);
assert.deepEqual(b.rows, a.rows, 'all complete covers, budgets and exact response survive pose/offset changes');
assert(b.rows.every(r => r.response.spheres > 10000), 'permanent refined leaves are not removed');
assert(b.rows.at(-1).response.terrainLift > 0, 'changed geometry still recovers from terrain');
assert(b.clearCounts.nearest < a.clearCounts.nearest / 4, 'remove repeated clear-sibling surface queries');
assert(b.clearCounts.sweep < a.clearCounts.sweep / 4, 'remove only disjoint complete terrain sweeps');
const expectedRidge = ridge(before);
assert(expectedRidge.response.blocked, 'fixture crosses terrain between clear endpoints');
assert.deepEqual(ridge(after), expectedRidge, 'previous endpoint bounds retain the intervening ridge');
const unsafe = source.replace('coverHierarchy(worldCover.slice(0, coverCount), true, history.proposalTree)',
  'coverHierarchy(worldCover.slice(0, coverCount), false, history.proposalTree)')
  .replace('if (node.stable && old.end-old.start === node.end-node.start) {', 'if (false) {')
  .replace('} else for (let i = node.start; i < node.end; i++) {',
    '} else for (let i = node.end; i < node.end; i++) {');
assert.notEqual(unsafe, source);
assert.notDeepEqual(ridge(await load(unsafe)), expectedRidge, 'endpoint-only bound mutant must fail');
console.log(JSON.stringify({pass: true, exactCases: b.rows.length, ridge: expectedRidge,
  before: a.clearCounts, after: b.clearCounts, oldEndpointMutantKilled: true}));
