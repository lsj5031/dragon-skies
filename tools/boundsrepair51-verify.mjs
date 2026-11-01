import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const out = resolve(process.argv[2]), report = JSON.parse(readFileSync(resolve(out, 'game.json')));
const hash = b => createHash('sha256').update(b).digest('hex');
const results = [];
// Independent complete triangle clipping against the actual finite 60x80x2
// fixture box. A half-space clearance is not substituted for finite overlap.
function inspect(pose, forwardShift = 0) {
  const inverse = new THREE.Matrix4().fromArray(pose.wallMatrix).invert();
  const v = new THREE.Vector3(), bounds = [[-30, 30], [-40, 40], [-1, 1]];
  let triangles = 0, intersections = 0, maximum = -Infinity;
  for (const mesh of pose.meshes) {
    const matrix = inverse.clone().multiply(new THREE.Matrix4().fromArray(mesh.matrixWorld));
    const points = [];
    for (let i = 0; i < mesh.position.length; i += 3) {
      v.fromArray(mesh.position, i).applyMatrix4(matrix); v.z += forwardShift;
      points.push(v.toArray()); maximum = Math.max(maximum, v.z);
    }
    const count = mesh.index?.length ?? points.length;
    for (let i = 0; i < count; i += 3) {
      triangles++;
      let polygon = [0, 1, 2].map(k => points[mesh.index ? mesh.index[i + k] : i + k]);
      if (bounds.some(([lo, hi], axis) => polygon.every(p => p[axis] < lo) ||
        polygon.every(p => p[axis] > hi))) continue;
      for (let axis = 0; axis < 3 && polygon.length; axis++) {
        for (const [limit, sign] of [[bounds[axis][0] + 1e-7, 1], [bounds[axis][1] - 1e-7, -1]]) {
          const clipped = [];
          for (let j = 0; j < polygon.length; j++) {
            const a = polygon[j], b = polygon[(j + 1) % polygon.length];
            const da = sign * (a[axis] - limit), db = sign * (b[axis] - limit);
            if (da >= 0) clipped.push(a);
            if ((da >= 0) !== (db >= 0)) {
              const t = da / (da - db);
              clipped.push(a.map((x, k) => x + (b[k] - x) * t));
            }
          }
          polygon = clipped;
        }
      }
      if (polygon.length) intersections++;
    }
  }
  return { triangles, intersections, clearance: -1 - maximum };
}
assert.equal(report.status, 'PASS');
for (const capture of report.captures) {
  const bytes = readFileSync(capture.path), poseBytes = readFileSync(capture.posePath);
  assert.equal(hash(bytes), capture.sha256);
  assert.equal(hash(poseBytes), capture.poseSHA256);
  assert.equal(bytes.readUInt32BE(16), 1600); assert.equal(bytes.readUInt32BE(20), 900);
  const pose = JSON.parse(poseBytes), result = inspect(pose);
  assert.equal(pose.meshes.length, 70);
  assert(pose.meshes.every(m => m.visible));
  assert.equal(result.triangles, 79088);
  assert.equal(result.intersections, 0, 'every actor triangle clears finite solid');
  assert(Math.abs(result.clearance - capture.state.clearance) < 1e-8);
  results.push({ name: capture.name, ...result, originalSHA256: capture.sha256 });
}
const contact = report.captures.find(c => c.name === '03-contact');
const negative = inspect(JSON.parse(readFileSync(contact.posePath)), 2);
assert(negative.intersections > 0, 'actual translated full-actor negative must intersect finite wall');
for (const [path, expected] of Object.entries(report.provenance.sources))
  assert.equal(hash(readFileSync(new URL('../' + path, import.meta.url))), expected, 'source provenance ' + path);
const verification = { status: 'PASS', scope: 'saved discrete full-actor finite-solid evidence, not CG/contact acceptance',
  results, negative: { operation: 'shift saved complete actor 2m toward wall in wall coordinates', ...negative } };
writeFileSync(resolve(out, 'verification.json'), JSON.stringify(verification, null, 2));
console.log(JSON.stringify(verification));
