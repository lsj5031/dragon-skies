import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
const root = new URL('../', import.meta.url).pathname;
const source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
const baseline = execFileSync('git', ['-C', root, 'show', 'f732601:src/world/collision.js'], {encoding:'utf8'});
async function load(text) {
  text = text.replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
    .replace("from './triangle-contact.js'", `from ${JSON.stringify(new URL('../src/world/triangle-contact.js', import.meta.url).href)}`)
    .replace('    history.position.copy(f.position);',
      '    globalThis.__lazyWorldProbe?.(history.historyCounts);\n    history.position.copy(f.position);');
  return (await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))).createCollision;
}
const stable = value => JSON.parse(JSON.stringify(value, (k,v) =>
  ['ms','buildMs','solveMs'].includes(k) ? undefined : v));
function run(create, indexOnly = false) {
  const ridge = new T.Mesh(new T.BufferGeometry().setFromPoints([
    new T.Vector3(-.1,4,-10),new T.Vector3(.1,4,-10),new T.Vector3(0,4,10)]));
  const near = new T.Mesh(new T.BoxGeometry(.1,.1,.1)); near.position.set(-24,4.3,0);
  const geometry = new T.BufferGeometry().setAttribute('position',
    new T.Float32BufferAttribute([-.15,0,0,.15,0,0,0,.01,.01],3).setUsage(T.DynamicDrawUsage));
  geometry.setIndex([0,1,2]);
  const mesh = new T.Mesh(geometry); mesh.name = 'body';
  const group = new T.Group(); group.add(mesh);
  const f = {position:new T.Vector3(-24,4,0),perched:true,speed:0,verticalSpeed:0,state:{}};
  const c = create({terrain:ridge,sources:[near]}), rows = [], counts = [];
  globalThis.__lazyWorldProbe = count => counts.push({...count});
  const step = (x,y) => {
    c.beginStep(f); f.position.set(x,y,0); group.position.copy(f.position);
    rows.push(stable({response:c.protectObject(group,f),root:f.position.toArray()}));
  };
  step(-24,4);
  if (indexOnly) geometry.setIndex([2,1,0]);
  else {
    for (let i=0;i<3;i++) geometry.attributes.position.setY(i,geometry.attributes.position.getY(i)-2);
    geometry.attributes.position.needsUpdate=true;
  }
  step(24,indexOnly?4:6);
  if (indexOnly) { geometry.attributes.position.needsUpdate=true; step(24,4); }
  delete globalThis.__lazyWorldProbe;
  return {rows,counts};
}
const before = await load(baseline), after = await load(source), expected = run(before), actual = run(after);
assert.deepEqual(actual.rows,expected.rows,'clear accepted geometry replays exactly after deformation before first old-endpoint query');
assert(actual.rows[0].response.spheres>8);
assert.equal(actual.counts[0].materializedCurrent,0,'clear refined owner constructs no world leaf center');
assert(actual.rows[1].response.blocked,'accepted old and deformed current endpoints still cross the ridge');
assert.deepEqual(run(after,true).rows,run(before,true).rows,'index generation and later position generation remain separate');
const marker = 'const pose = frame.groups?.get(owner)?.pose ?? frame.pose, start = owner.start ?? owner.coverStart;';
assert(source.includes(marker));
const live = source.replace(marker,'const pose = sourcePose(record.mesh.geometry.attributes.position, record.mesh.geometry.index), start = owner.start ?? owner.coverStart;');
assert.notDeepEqual(run(await load(live)).rows,expected.rows,'replaying from live deformed geometry mutant killed');
const matrixAlias = source.replace('frame.matrix = o.matrixWorld.clone();','frame.matrix = o.matrixWorld;');
assert.notEqual(matrixAlias,source);
assert.notDeepEqual(run(await load(matrixAlias)).rows,expected.rows,'aliased accepted world matrix mutant killed');
console.log(JSON.stringify({pass:true,exactCases:actual.rows.length+run(after,true).rows.length,
  completeLeaves:actual.rows[0].response.spheres,clearWorldCenters:actual.counts[0].materializedCurrent,
  liveGeometryMutantKilled:true,matrixAliasMutantKilled:true}));
