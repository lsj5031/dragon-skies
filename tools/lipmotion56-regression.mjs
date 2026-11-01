import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as T from 'three';
import { createCollision } from '../src/world/collision.js';
import { Dragon } from '../src/dragon/dragon.js';

const root = new URL('../', import.meta.url);
const base = '03421648e7150762d4176917ae4ecfe0f46ab631';
const oldSource = execFileSync('git', ['-C', root.pathname, 'show', `${base}:src/world/collision.js`],
  { encoding: 'utf8' });
const moduleURL = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
const resolveThree = source => source.replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`);
const old = await import(moduleURL(resolveThree(oldSource)));
const semantic = value => JSON.parse(JSON.stringify(value, (key, item) =>
  /^(?:ms|buildMs|solveMs|snapshotMs|transactionMs)$/.test(key) ? undefined : item));
const dragons = [old.createCollision, createCollision].map(create => {
  const floor = new T.Mesh(new T.PlaneGeometry(100, 100).rotateX(-Math.PI / 2));
  return new Dragon({ lod: 'near', start: new T.Vector3(0, 8, 0), ground: () => 0,
    collision: create({ sources: [floor] }) });
});
for (let i = 0; i < 12; i++) {
  const rows = dragons.map(d => {
    if (i === 0) d.flight.perch();
    if (i === 6) d.flight.takeOff();
    d.flight.collision.beginStep(d.flight); d.update(1 / 120);
    const envelope = semantic(d.flight.collision.protectObject(d.group, d.flight));
    const meshes = [];
    d.group.traverseVisible(o => { if (o.isMesh) meshes.push([o.name,
      Array.from(o.geometry.attributes.position.array), o.position.toArray(), o.quaternion.toArray()]); });
    return { root: d.flight.position.toArray(), controls: { ...d.flight.controls }, envelope,
      meshSHA256: createHash('sha256').update(JSON.stringify(meshes)).digest('hex') };
  });
  assert.deepEqual(rows[1], rows[0], `trusted-base production-default differential step ${i}`);
}
// Removing the new ownership separation must restore the actual finite-lip
// failure. Run the unchanged behavior assertions, including the ceiling.
const source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
const mutant = source.replace('owner?.finiteSupportLanding &&', 'false &&');
assert.notEqual(mutant, source);
const regression = readFileSync(new URL('./seamdeparture55-regression.mjs', import.meta.url), 'utf8')
  .replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replace("'../src/world/collision.js'", JSON.stringify(moduleURL(resolveThree(mutant))))
  .replace("'./slopecontact52-witness.mjs'", JSON.stringify(new URL('./slopecontact52-witness.mjs', import.meta.url).href));
await assert.rejects(import(moduleURL(regression)), /blocked forward motion must retain separating takeoff ascent/);
console.log(JSON.stringify({ passed: true, base, productionDefaultMatchedSteps: 12,
  phases: ['perch', 'takeoff'], mutation: { name: 'remove ascent ownership separation', killed: true },
  scope: 'bounded behavior and default differential, not route or CG acceptance' }));
