import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createCollision } from '../src/world/collision.js';

// Controlled production-stage witnesses, not a natural-scene safety claim.
// All motion is normal to this finite wall, within its YZ interior. Thus the
// minimum sphere/box gap along each segment is exactly the minimum endpoint
// X gap; a planar triangle's complete swept prism has the same exact bound.
const rows = [];
for (const posed of [false, true]) {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(1, 30, 30));
  const c = createCollision({ sources: [wall] }), group = new THREE.Group();
  if (posed) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(
      [-4, -.4, -.4, -4, .4, -.4, -4, 0, .4], 3));
    const mesh = new THREE.Mesh(geometry); mesh.name = 'clean-entry-triangle'; group.add(mesh);
  }
  const f = { position: new THREE.Vector3(10, 0, 0), heading: -Math.PI / 2,
    pitch: 0, speed: 34, verticalSpeed: 0, targetAlt: 0, turnRate: 0,
    state: {}, arrivalRevision: 0 };
  let minBodyGap = Infinity, minPosedGap = Infinity, contacts = 0;
  const trace = [];
  assert.equal(c.radius, 3.4);
  assert.equal(c.nearest(f.position, 3.4), -1, 'genuine clear body start');
  for (let step = 0; step < 48; step++) {
    const start = f.position.clone();
    c.beginStep(f);
    f.position.x -= 34 / 120;
    if (!process.argv.includes('--skip-body')) c.resolve(f, 1 / 120);
    const body = f.position.clone();
    group.position.copy(f.position);
    const result = process.argv.includes('--skip-posed') ? {} : c.protectObject(group, f);
    const end = f.position.clone();
    assert(start.distanceTo(end) <= 34 / 120 + 1e-9,
      'clear-entry response stays within one unchanged maximum-speed step');
    for (const [stage, a, b] of [['body', start, body], ['posed', body, end]]) {
      const gap = Math.min(a.x, b.x) - .5 - c.radius;
      minBodyGap = Math.min(minBodyGap, gap);
      assert(gap >= -1e-9, `${stage} complete swept body segment stays outside`);
    }
    if (posed) {
      const gap = Math.min(start.x, end.x) - 4 - .5;
      minPosedGap = Math.min(minPosedGap, gap);
      assert(gap >= -1e-9, 'complete accepted posed-triangle swept prism stays outside');
    }
    assert(!result.recovering, 'clear entry must not be relabeled embedded recovery');
    if (start.distanceTo(end) < 34 / 120 - 1e-6) contacts++;
    trace.push({ start: start.toArray(), body: body.toArray(), end: end.toArray() });
  }
  assert(contacts > 0, 'fixture reaches and responds to the actual wall');
  rows.push({ posed, minBodyGap, minPosedGap: posed ? minPosedGap : null, contacts, trace });
}
const sources = Object.fromEntries(['../src/world/collision.js', './support35-clean-entry-regression.mjs']
  .map(path => [path, createHash('sha256').update(readFileSync(new URL(path, import.meta.url))).digest('hex')]));
console.log(JSON.stringify({ passed: true, steps: 96, sources, rows,
  limitation: 'Axis-normal finite-wall witness only. Natural embedded starts, arbitrary posed sweeps, occlusion and CG gates remain OPEN.' }));
