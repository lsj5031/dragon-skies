import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
const root = new URL('../', import.meta.url).pathname;
const source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
const baseline = execFileSync('git', ['-C', root, 'show', '61e9bf8:src/world/collision.js'], {encoding: 'utf8'});
async function load(text) {
  text = text.replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
    .replace("from './triangle-contact.js'", `from ${JSON.stringify(new URL('../src/world/triangle-contact.js', import.meta.url).href)}`)
    .replace('    history.position.copy(f.position);',
      '    globalThis.__acceptedFrameProbe?.(f, history, coverCount);\n    history.position.copy(f.position);');
  return (await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))).createCollision;
}
const stable = value => JSON.parse(JSON.stringify(value, (k, v) =>
  ['ms', 'buildMs', 'solveMs'].includes(k) ? undefined : v));
function fixture(create, claw = false) {
  const ridge = new T.Mesh(new T.BufferGeometry().setFromPoints([
    new T.Vector3(-.1, 4, -10), new T.Vector3(.1, 4, -10), new T.Vector3(0, 4, 10)]));
  const near = new T.Mesh(new T.BoxGeometry(.1, .1, .1)); near.position.set(24, 4.3, 0);
  const c = create({terrain: ridge, sources: [near]}), group = new T.Group();
  const original = claw ? [-.15, 0, 0, .15, 0, 0, 0, .02, .01] : [-.01, 0, 0, .01, 0, 0, 0, .01, 0];
  const geometry = new T.BufferGeometry().setAttribute('position',
    new T.Float32BufferAttribute(original, 3).setUsage(T.DynamicDrawUsage));
  const body = new T.Mesh(geometry); body.name = claw ? 'footclaw0' : 'body'; group.add(body);
  const marker = new T.Mesh(new T.BufferGeometry().setAttribute('position',
    new T.Float32BufferAttribute([0, 8, 0, .01, 8, 0, 0, 8.01, 0], 3)));
  marker.name = 'marker'; group.add(marker);
  const f = {position: new T.Vector3(-24, 4, 0), perched: true, speed: 0, verticalSpeed: 0, targetAlt: 4, state: {}};
  function step(x, y, visible = true, scale = 1, controller = f) {
    c.beginStep(controller); controller.position.set(x, y, 0); group.position.copy(controller.position);
    body.visible = visible;
    geometry.attributes.position.array.set(original.map(v => v * scale));
    geometry.attributes.position.needsUpdate = true;
    return stable({response: c.protectObject(group, controller), root: controller.position.toArray()});
  }
  return {c, group, f, step};
}
function hidden(create) {
  const s = fixture(create); s.step(-24, 4); s.step(24, 6, false); s.step(24, 6, false);
  return s.step(24, 4);
}
function dormant(create) {
  const s = fixture(create, true), rows = [s.step(-24, 4), s.step(24, 6, true, .02), s.step(24, 4)];
  return rows;
}
function interleaved(create) {
  const s = fixture(create); s.step(-24, 4);
  const other = {...s.f, position: new T.Vector3(24, 8, 0), state: {}};
  s.step(24, 8, true, 1, other);
  return s.step(24, 4);
}
const before = await load(baseline), after = await load(source);
for (const scenario of [hidden, dormant, interleaved]) {
  const expected = scenario(before);
  assert.deepEqual(scenario(after), expected, scenario.name + ' exact response and root');
}
assert(hidden(after).response.blocked, 'hidden mesh retains its accepted crossing');
assert(dormant(after).at(-1).response.blocked, 'reappearing claw descendants retain their last accepted crossing');
const sameArena = source.replace('this.arenas = [[], []];', 'this.arenas = Array(2).fill([]);');
assert.notEqual(sameArena, source);
assert.notDeepEqual(hidden(await load(sameArena)), hidden(before), 'proposal/accepted arena alias mutant killed');
const forgetDormant = source.replace('this.legacy.set(source, {center: old.center.clone(), r: old.r});', '// Dropped dormant endpoint.');
assert.notEqual(forgetDormant, source);
assert.notDeepEqual(dormant(await load(forgetDormant)), dormant(before), 'current-frontier-only history mutant killed');
const counts = [];
globalThis.__acceptedFrameProbe = (f, history, covers) => counts.push({...history.historyCounts, covers});
const clear = fixture(after); clear.step(24, 8); clear.step(24, 8); clear.step(24, 8);
delete globalThis.__acceptedFrameProbe;
assert(counts.every(c => c.leafPublications === 0 && c.frames === 2));
assert(counts.at(-1).replayed === 0, 'clear bounds do not materialize old endpoints');
assert(counts.at(-1).frozen === 0, 'stable frontier publishes only frame ownership');
console.log(JSON.stringify({pass: true, exactScenarios: 3, arenaAliasMutantKilled: true,
  dormantFrontierMutantKilled: true, clear: counts.at(-1)}));
