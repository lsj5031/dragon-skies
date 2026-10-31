import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCollision, createTerrainEnvelope } from '../src/world/collision.js';

function terrain(points, indexed = true) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  if (indexed) geometry.setIndex([0, 1, 2]);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
}

// Independent dense surface sampling checks interior, edge and vertex maxima.
// The production solver must bound every sampled surface point, not only the
// triangle's vertices, including reversed winding and world transforms.
let samples = 0;
for (const indexed of [true, false]) for (const reverse of [false, true]) {
  const ps = [[-4, -8, -3], [5, 17, -2], [-1, 4, 6]];
  if (reverse) ps.reverse();
  const mesh = terrain(ps, indexed);
  mesh.position.set(2, 7, -3);
  mesh.rotation.y = 0.37;
  const envelope = createTerrainEnvelope(mesh);
  const world = ps.map(p => new THREE.Vector3(...p).applyMatrix4(mesh.matrixWorld));
  for (let x = -4; x <= 8; x += 1.5) for (let z = -7; z <= 4; z += 1.5) {
    const p = new THREE.Vector3(x, -100, z), r = 1.3;
    const actual = envelope.floor(p, r);
    let lower = -Infinity;
    for (let i = 0; i <= 100; i++) for (let j = 0; j <= 100-i; j++) {
      const q = world[0].clone().multiplyScalar(i/100)
        .addScaledVector(world[1], j/100).addScaledVector(world[2], 1-(i+j)/100);
      const d2 = (q.x-x)**2 + (q.z-z)**2;
      if (d2 <= r*r) lower = Math.max(lower, q.y + Math.sqrt(r*r-d2));
      samples++;
    }
    if (Number.isFinite(lower)) {
      assert(actual >= lower - 1e-7, 'never underestimates the sphere/triangle envelope');
      assert(actual-lower < 0.65, 'does not replace a triangle with an infinite plane');
    }
  }
}

const flat = terrain([[-100, 0, -100], [100, 0, -100], [0, 0, 100]]);
const envelope = createTerrainEnvelope(flat);
assert.equal(envelope.floor(new THREE.Vector3(0,-10,0),2), 2);
assert.equal(envelope.floor(new THREE.Vector3(1000,-10,1000),2), -Infinity);
assert(envelope.sweep(new THREE.Vector3(-5,2,0),1,new THREE.Vector3(5,2,0),1));
assert(!envelope.sweep(new THREE.Vector3(0,1,0),2,new THREE.Vector3(0,1,0),2),
  'stationary face overlap is contact too');
assert(!envelope.sweep(new THREE.Vector3(-5,2,0),1,new THREE.Vector3(5,-2,0),1),
  'continuous face crossing is rejected');
assert(!envelope.sweep(new THREE.Vector3(-5,2,0),0.1,new THREE.Vector3(5,2,0),3),
  'radius growth participates in continuous contact');
const ridge = createTerrainEnvelope(terrain([[-0.1,4,-10],[0.1,4,-10],[0,4,10]]));
const left = new THREE.Vector3(-2,4,0), right = new THREE.Vector3(2,4,0);
assert.equal(ridge.floor(left,0.2),-Infinity);
assert.equal(ridge.floor(right,0.2),-Infinity);
assert(!ridge.sweep(left,0.2,right,0.2),
  'a narrow ridge between clear endpoints cannot tunnel through the envelope');
assert(ridge.sweep(left.clone().setY(5),0.2,right.clone().setY(5),0.2));
const cameraCollision=createCollision({terrain:terrain([[-0.1,4,-10],[0.1,4,-10],[0,4,10]])});
const lens=right.clone();
cameraCollision.clipCamera(left,lens,0.2);
assert(lens.x < 0, 'terrain occlusion clips the lens on the subject side of the ridge');
assert(ridge.sweep(left,0.2,lens,0.2), 'clipped lens ray stays clear of rendered ground');
let seed=17;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
const rp=[[-3,1,-4],[4,7,-2],[-1,3,5]], rm=terrain(rp);
const re=createTerrainEnvelope(rm), tri=new THREE.Triangle(...rp.map(p=>new THREE.Vector3(...p)));
const closest=new THREE.Vector3(), center=new THREE.Vector3();
let sweptSamples=0;
for (let i=0;i<400;i++) {
  const a=new THREE.Vector3(random()*12-6,random()*12-2,random()*12-6);
  const b=new THREE.Vector3(random()*12-6,random()*12-2,random()*12-6);
  const ar=0.1+random(),br=0.1+random();
  let collision=false;
  for (let j=0;j<=128;j++) {
    center.lerpVectors(a,b,j/128);
    tri.closestPointToPoint(center,closest);
    if (center.distanceTo(closest)<ar+(br-ar)*j/128-1e-7) collision=true;
    sweptSamples++;
  }
  if (collision) assert(!re.sweep(a,ar,b,br), 'independent dense triangle sweep cannot be missed');
}
const group = new THREE.Group();
group.add(terrain([[-2, 0, -1], [2, 0, -1], [0, 0, 2]]));
const collision = createCollision({terrain:flat});
const flight = {position:new THREE.Vector3(0,-2,0),targetAlt:-2,verticalSpeed:-2,
  pitch:0,speed:20,state:{altitude:-2}};
group.position.copy(flight.position);
assert(!collision.handlesTerrain(flight), 'unmanaged distant controllers retain their body floor');
let maxCorrection = 0;
for (let i=0;i<40;i++) {
  collision.beginStep(flight);
  assert(collision.handlesTerrain(flight));
  const result = collision.protectObject(group,flight);
  maxCorrection = Math.max(maxCorrection,result.terrainLift);
  assert(result.terrainLift <= 0.25, 'embedded recovery never teleports out');
  assert(Number.isFinite(flight.position.y));
}
assert(flight.position.y > 0, 'embedded geometry actually recovers');
assert(maxCorrection > 0, 'a disabled response fails the behavioral gate');
console.log(JSON.stringify({passed:true,samples,sweptSamples,maxCorrection,finalY:flight.position.y}));
