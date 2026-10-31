import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';

let source = readFileSync(new URL('../src/world/collision.js', import.meta.url), 'utf8');
if (process.env.MUTATION === 'open-volume')
  source = source.replace('topology.closed[component] ? componentBase + component : -1', 'componentBase + component');
if (process.env.MUTATION === 'closed-disabled')
  source = source.replace('topology.closed[component] ? componentBase + component : -1', '-1');
if (process.env.MUTATION === 'stale-index')
  source = source.replace('i?.version', '0');
if (process.env.MUTATION === 'stale-position')
  source = source.replace('data.version', '0');
const { createCollision } = await import(`data:text/javascript;base64,${Buffer.from(
  source.replace("'three'", JSON.stringify(import.meta.resolve('three')))).toString('base64')}`);
const plane = y => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(40,40).rotateX(-Math.PI/2));
  mesh.position.y = y; return mesh;
};
// Analytic, independently known geometry, not a historical winding oracle.
for (const y of [0,16]) {
  const c = createCollision({ sources:[plane(y)] });
  for (const side of [-1,1]) {
    const p = new THREE.Vector3(0,y+side*.05,0);
    assert.equal(c.insideAbove(p),false);
    assert(Math.abs(c.nearest(p,4)-.05)<1e-9);
    c.projectSphere(p);
    assert(Math.abs(p.y-(y+side*3.402))<1e-9);
  }
  const far = new THREE.Vector3(0,y-8,0);
  assert.equal(c.projectSphere(far),null,'open roof has no infinite volume');
}
const box = new THREE.Mesh(new THREE.BoxGeometry(20,20,20));
assert(createCollision({sources:[box]}).insideAbove(new THREE.Vector3()));
// Remove a face using a versioned edit of the SAME index buffer and count.
// Replace both triangles with degenerate triangles, leaving an open box.
const index = box.geometry.index;
const saved = index.array.slice(0,6);
for(let i=0;i<6;i++)index.setX(i,0);
index.needsUpdate=true;
const open = createCollision({sources:[box]});
assert.equal(open.insideAbove(new THREE.Vector3()),false,'index version invalidates closure');
assert.equal(open.nearest(new THREE.Vector3(),24),10,'other surfaces survive opening');
for(let i=0;i<6;i++)index.setX(i,saved[i]);
index.needsUpdate=true;
assert(createCollision({sources:[box]}).insideAbove(new THREE.Vector3()),'restored closed box');
// Same position buffer and triangle counts; separate one duplicate seam vertex.
const positions=box.geometry.attributes.position, x=positions.getX(0);
positions.setX(0,x+1);positions.needsUpdate=true;
assert.equal(createCollision({sources:[box]}).insideAbove(new THREE.Vector3()),false,
  'position version invalidates welded closure');
positions.setX(0,x);positions.needsUpdate=true;
assert(createCollision({sources:[box]}).insideAbove(new THREE.Vector3()));
console.log(JSON.stringify({passed:true,analyticOpenFloorRoof:true,closedBox:true,
  indexVersionClosure:true,positionVersionClosure:true,mutation:process.env.MUTATION??null}));
