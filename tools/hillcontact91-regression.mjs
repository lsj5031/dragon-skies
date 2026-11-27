import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
import {FlightController} from '../src/dragon/flight.js';
import {admitsPose} from '../src/dragon/display.js';

// A steep, finite ridge: the dragon sprints into it at low altitude and the
// flight keeps proposing forward motion all the way up the face.
const SLOPE = 6, HEIGHT = 90, START = new T.Vector3(0, 45, -90);
const height = (x, z) => Math.min(HEIGHT, Math.max(0, SLOPE * z));

const root = new URL('../', import.meta.url).pathname;
const source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
const head = execFileSync('git', ['-C', root, 'show', 'HEAD:src/world/collision.js'],
  {encoding: 'utf8'});
async function load(text) {
  text = text.replace("from 'three'", `from ${JSON.stringify(import.meta.resolve('three'))}`)
    .replace("from './triangle-contact.js'",
      `from ${JSON.stringify(new URL('../src/world/triangle-contact.js', import.meta.url).href)}`);
  return import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'));
}
const api = await load(source), retired = await load(head);

function terrain() {
  const geometry = new T.PlaneGeometry(520, 520, 160, 160).rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) position.setY(i, height(position.getX(i), position.getZ(i)));
  geometry.computeVertexNormals();
  return new T.Mesh(geometry);
}

// Roughly the dragon's posed extent: torso, head and the 14 m wing box.
function body() {
  const group = new T.Group();
  const torso = new T.Mesh(new T.BoxGeometry(2.4, 1.6, 9)); torso.name = 'body';
  const head = new T.Mesh(new T.BoxGeometry(1.4, 1.2, 2)); head.name = 'head';
  head.position.set(0, 0.3, 5);
  const wing = new T.Mesh(new T.BoxGeometry(14, 0.2, 3)); wing.name = 'wingmem';
  wing.position.set(0, 0.6, 0);
  group.add(torso, head, wing);
  return group;
}

// The retired presentation gate: any rejected or recovering proposal withheld
// the displayed pose, even when the terrain response had already moved the root.
const retiredShown = r => !(r.recovering || r.blocked || r.solidSweepBlocked ||
  r.narrowphase?.exhausted || r.accepted === false);
// Today's gate is imported from the production display module, so this test
// follows it instead of restating it.
const shown = admitsPose;

function run(collisionApi, gate) {
  const collision = collisionApi.createCollision({terrain: terrain(), radius: 3.4});
  const group = body();
  const flight = new FlightController({start: START.clone(), heading: 0, scale: 1,
    ground: height, collision, speed: 34});
  flight.input = {turn: 0, pitch: 0, sprint: true, manual: true, held: 1};
  flight.manualBlend = 1;
  const dt = 1 / 60;
  let hidden = 0, worst = 0, consecutive = 0, recovering = 0, below = 0;
  for (let i = 0; i < 600; i++) {
    collision.beginStep(flight);
    flight.update(dt);
    group.position.copy(flight.position);
    group.updateMatrixWorld(true);
    const response = collision.protectObject(group, flight);
    if (response.recovering) recovering++;
    if (gate(response)) consecutive = 0;
    else { hidden++; consecutive++; worst = Math.max(worst, consecutive); }
    if (flight.position.y < height(flight.position.x, flight.position.z) - 0.5) below++;
  }
  return {hidden, worst, recovering, below, endZ: +flight.position.z.toFixed(2)};
}

const before = run(retired, retiredShown);
const after = run(api, shown);
const displayOnly = run(api, retiredShown);
assert(before.worst > 60, `retired gate froze the display for ${before.worst} frames`);
assert(displayOnly.worst > 60, `the display gate alone must stay load-bearing (${displayOnly.worst})`);
assert(before.recovering > 30, `retired collision churned ${before.recovering} recovering frames`);
assert.equal(after.recovering, 0, 'the corrected root stops the endless recovering state');
assert.equal(after.hidden, 0, 'a corrected root is shown on every frame');
assert.equal(after.below, 0, 'the root never settles below the hill surface');
assert(after.endZ > 60, `the dragon clears the ridge (z=${after.endZ})`);
console.log(JSON.stringify({pass: true,
  ridge: {slope: SLOPE, height: HEIGHT, startY: START.y, speed: 34, steps: 600},
  before, displayOnly, after,
  scope: 'Focused hill-contact root recovery and display gate; full actor route is a separate check.',
}));
