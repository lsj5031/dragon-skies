import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const base = execFileSync('git', ['-C', root, 'show',
  '3c3834782bee6d042da39a3555a9232f4515ad21:src/world/collision.js'], { encoding: 'utf8' });
let candidate = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
if (process.argv.includes('--broken-height')) candidate = candidate.replace(
  'const dy = Math.max(run[2] - p.y, 0, p.y - run[3]);', 'const dy = Infinity;');
const load = async source => {
  source = source.replace("'three'", JSON.stringify(import.meta.resolve('three')))
    .replace('let query = 0;', 'let query = 0; export let visits = 0;')
    .replaceAll('for (const t of a) {', 'for (const t of a) { visits++;')
    .replace('const t = a[i];', 'const t = a[i]; visits++;');
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
};
const modules = await Promise.all([load(base), load(candidate)]);
// All layers occupy the same XZ cells. Tall triangles cross many height runs.
// Duplicate surfaces expose nearest tie/normal ordering via pushout.
const vertices = [];
for (let layer = -128; layer <= 128; layer++)
  for (let j = 0; j < 32; j++) vertices.push(-1, layer, -1, 1, layer, -1, 0, layer, 1);
vertices.push(-1, -140, -1, 1, 140, -1, 0, 0, 1);
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
const solid = new THREE.Mesh(geometry);
const owners = modules.map(m => m.createCollision({ sources: [solid] }));
let checks = 0;
for (const y of [-140, -128, -32, -1, 0, 1, 31, 127, 128, 140])
  for (const offset of [0, 1e-10, -.25, .5])
    for (const radius of [.08, .8, 3.4, 3.39, 4, 24, 256]) {
      const p = new THREE.Vector3(0, y + offset, 0);
      assert.equal(owners[1].nearest(p, radius), owners[0].nearest(p, radius));
      const points = owners.map(c => {
        const q = p.clone(); const delta = c.projectSphere(q, radius);
        return { q: q.toArray(), delta: delta?.toArray() };
      });
      assert.deepEqual(points[1], points[0], 'surface, normal and tie order');
      checks++;
    }
assert(modules[1].visits < modules[0].visits / 4, 'reject runs, not only individual records');
console.log(JSON.stringify({ passed: true, checks, baselineVisits: modules[0].visits,
  candidateVisits: modules[1].visits }));
