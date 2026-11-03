import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
const root = new URL('../', import.meta.url).pathname;
const source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
const baseline = execFileSync('git', ['-C', root, 'show', '85d849c:src/world/collision.js'], {encoding: 'utf8'});
async function load(text) {
  text = text.replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
    .replace("from './triangle-contact.js'", `from ${JSON.stringify(new URL('../src/world/triangle-contact.js', import.meta.url).href)}`);
  return (await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))).createCollision;
}
const stable = x => JSON.parse(JSON.stringify(x, (k, v) => ['ms', 'buildMs', 'solveMs'].includes(k) ? undefined : v));
function standing(create) {
  const floor = new T.Mesh(new T.BoxGeometry(100, 2, 100)); floor.position.y = -1;
  const geometry = new T.BufferGeometry().setAttribute('position',
    new T.Float32BufferAttribute([-4, -1.1, 0, 4, -1.1, 0, -4, -1.1, .02], 3).setUsage(T.DynamicDrawUsage));
  const group = new T.Group(); group.add(new T.Mesh(geometry));
  const f = {position: new T.Vector3(0, 1.2, 0), perched: true, speed: 0, verticalSpeed: 0, targetAlt: 1.2, state: {}};
  const c = create({sources: [floor], terrain: floor});
  const rows = [], counts = {clones: 0, arrays: 0};
  group.position.copy(f.position); c.beginStep(f); c.protectObject(group, f);
  const clone = T.Vector3.prototype.clone, toArray = T.Vector3.prototype.toArray;
  T.Vector3.prototype.clone = function(...args) { counts.clones++; return clone.apply(this, args); };
  T.Vector3.prototype.toArray = function(...args) { counts.arrays++; return toArray.apply(this, args); };
  try {
    for (const y of [1.2, 1.15, 1.3]) {
      c.beginStep(f); f.position.y = y; group.position.copy(f.position);
      geometry.attributes.position.needsUpdate = true;
      rows.push(stable({response: c.protectObject(group, f), root: f.position.toArray()}));
    }
  } finally { T.Vector3.prototype.clone = clone; T.Vector3.prototype.toArray = toArray; }
  return {rows, counts};
}
function ridge(create) {
  const terrain = new T.Mesh(new T.BufferGeometry().setFromPoints([
    new T.Vector3(-.1, 4, -10), new T.Vector3(.1, 4, -10), new T.Vector3(0, 4, 10),
  ]));
  const group = new T.Group();
  group.add(new T.Mesh(new T.BufferGeometry().setAttribute('position',
    new T.Float32BufferAttribute([-.01, 0, 0, .01, 0, 0, 0, .01, 0], 3).setUsage(T.DynamicDrawUsage))));
  const f = {position: new T.Vector3(-24, 4, 0), perched: true, speed: 0, verticalSpeed: 0, targetAlt: 4, state: {}};
  const c = create({terrain});
  group.position.copy(f.position); c.beginStep(f); c.protectObject(group, f);
  c.beginStep(f); f.position.x = 24; group.position.copy(f.position);
  return stable({response: c.protectObject(group, f), root: f.position.toArray()});
}
function posed(create) {
  const floor = new T.Mesh(new T.BoxGeometry(20, 2, 20)); floor.position.y = -1;
  const group = new T.Group(), geometry = new T.BufferGeometry().setAttribute('position',
    new T.Float32BufferAttribute([-.1, 0, 0, .1, 0, 0, 0, 0, .02], 3).setUsage(T.DynamicDrawUsage));
  group.add(new T.Mesh(geometry));
  const f = {position: new T.Vector3(0, .1, 0), perched: true, speed: 0, verticalSpeed: 0, targetAlt: .1, state: {}};
  const c = create({sources: [floor], geometricCoverRefinement: true});
  group.position.copy(f.position); c.beginStep(f); c.protectObject(group, f); c.usePosedBodyEnvelope(f);
  c.beginStep(f); c.protectObject(group, f);
  return c.inspectTriangleCovers(f);
}
const before = await load(baseline), after = await load(source), a = standing(before), b = standing(after);
assert.deepEqual(b.rows, a.rows, 'padding, complete leaves, budgets, changed geometry and recovery remain exact');
assert(b.counts.clones < a.counts.clones / 10 && b.counts.arrays < a.counts.arrays / 10,
  'remove unused coordinate expansion, recursive midpoint clones and fresh history vectors');
assert.deepEqual(posed(after), posed(before), 'posed inspection retains complete triangle coordinates');
assert(posed(after).every(s => Array.isArray(s.triangle) && s.triangle.length === 3));
const expected = ridge(before);
assert(expected.response.blocked);
assert.deepEqual(ridge(after), expected, 'history reuse does not mutate the previous endpoint before sweep');
const alias = source.replace('accepted.center.copy(s.center).add(offset);', 'accepted.center = s.center;')
  .replace('this.arenas = [[], []];', 'this.arenas = Array(2).fill([]);');
assert.notEqual(alias, source);
assert.notDeepEqual(ridge(await load(alias)), expected, 'aliased previous-history mutant must lose ridge protection');
console.log(JSON.stringify({pass: true, cases: b.rows.length, before: a.counts, after: b.counts,
  completeCovers: b.rows.map(r => r.response.spheres), posedEvidenceExact: true, aliasHistoryMutantKilled: true}));
