import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
const root = new URL('../', import.meta.url).pathname;
const source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
const baseline = execFileSync('git', ['-C', root, 'show', 'fc63dc2:src/world/collision.js'], {encoding: 'utf8'});
async function load(text) {
  text = text.replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
    .replace("from './triangle-contact.js'", `from ${JSON.stringify(new URL('../src/world/triangle-contact.js', import.meta.url).href)}`)
    .replace('    history.position.copy(f.position);',
      '    globalThis.__standingGroupProbe?.(history.historyCounts);\n    history.position.copy(f.position);');
  return (await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))).createCollision;
}
const stable = value => JSON.parse(JSON.stringify(value, (k,v) =>
  ['ms', 'buildMs', 'solveMs'].includes(k) ? undefined : v));
function clear(create) {
  const floor = new T.Mesh(new T.BoxGeometry(100, 2, 100)); floor.position.y = -1;
  const geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([
    -4, -1.165, 0, 4, -1.165, 0, -4, -1.165, .02
  ], 3).setUsage(T.DynamicDrawUsage));
  const group = new T.Group(), mesh = new T.Mesh(geometry); mesh.name = 'leading0'; group.add(mesh);
  const f = {position: new T.Vector3(0, 1.2, 0), perched: true, speed: 0, verticalSpeed: 0, state: {}};
  const c = create({sources: [floor], terrain: floor}), rows = [], counts = [];
  globalThis.__standingGroupProbe = count => counts.push({...count});
  for (const y of [1.2, 8.2, 8.2]) {
    c.beginStep(f); f.position.y = y; group.position.copy(f.position);
    rows.push(stable({response: c.protectObject(group,f), root: f.position.toArray()}));
  }
  delete globalThis.__standingGroupProbe;
  return {rows, counts};
}
function embedded(create) {
  const trunk = new T.Mesh(new T.BoxGeometry(1, 6, 1)); trunk.position.set(2, 3, 0);
  const group = new T.Group(); group.add(new T.Mesh(new T.BoxGeometry(1, 1, 1)));
  const f = {position: new T.Vector3(2, 1.2, 0), perched: true, speed: 0, verticalSpeed: 0, state: {}};
  const c = create({sources: [trunk]}); c.beginStep(f); group.position.copy(f.position);
  return stable({response: c.protectObject(group,f), root: f.position.toArray()});
}
const before = await load(baseline), after = await load(source), a = clear(before), b = clear(after);
assert.deepEqual(b.rows, a.rows, 'exact complete padded geometry, accepted offsets and finite responses');
assert(b.rows.every(r => r.response.spheres > 10000));
assert.equal(b.counts.at(-1).groups, 1);
assert.equal(b.counts.at(-1).hierarchyLeaves, 0, 'clear source owner never builds/refits its full frontier');
assert.equal(b.counts.at(-1).expandedGroups, 0);
assert.equal(b.counts.at(-1).leafPublications, 0, 'clear frame still publishes accepted frame ownership');
const expected = embedded(before);
assert(expected.response.pushes > 0 && expected.response.displacement > 0);
assert.deepEqual(embedded(after), expected, 'uncertain groups retain exact embedded recovery');
const skip = source.replace('if (node.currentMin) {', 'if (node.currentMin) { continue;');
assert.notEqual(skip, source);
assert.notDeepEqual(embedded(await load(skip)), expected, 'discarded uncertain frontier mutant killed');
console.log(JSON.stringify({pass:true, exactCases:b.rows.length+1, worldLeaves:b.rows.at(-1).response.spheres,
  clear:b.counts.at(-1), uncertainSkipMutantKilled:true}));
