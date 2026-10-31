import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createCollision} from '../src/world/collision.js';

// Exercise both density-selected grids, world transforms, cell boundaries,
// winding-independent containment and the retained coarse recovery path.
const scan=new THREE.Mesh(new THREE.SphereGeometry(10,224,128));
scan.position.set(-11,4,8);scan.rotation.set(.2,.4,.1);scan.scale.set(1.3,.8,1.1);
const slab=new THREE.Mesh(new THREE.BoxGeometry(.4,20,20));slab.position.set(17,2,0);
const root=new THREE.Group();root.add(scan,slab);root.updateMatrixWorld(true);
const triangles=[];
root.traverse(o=>{
 if(!o.isMesh)return;const p=o.geometry.attributes.position,idx=o.geometry.index;
 for(let i=0;i<idx.count;i+=3)triangles.push(new THREE.Triangle(...[0,1,2].map(j=>
  new THREE.Vector3().fromBufferAttribute(p,idx.getX(i+j)).applyMatrix4(o.matrixWorld))));
});
const collision=createCollision({sources:[root]});
assert(collision.triCount>50000);
let seed=17;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
const q=new THREE.Vector3();let queries=0;
for(let i=0;i<120;i++){
 const p=new THREE.Vector3(random()*55-30,random()*30-10,random()*40-12);
 // Include exact and near-boundary queries at both bucket sizes.
 if(i%3===0)p.x=Math.round(p.x)+(i%2?1e-10:0);
 if(i%4===0)p.z=Math.round(p.z/6)*6;
 const r=[.08,.8,3.4,4,24,256][i%6];
 let expected=r;
 for(const t of triangles){t.closestPointToPoint(p,q);expected=Math.min(expected,p.distanceTo(q));}
 const actual=collision.nearest(p,r);
 if(expected===r)assert.equal(actual,-1);else assert(Math.abs(actual-expected)<1e-9,'exact indexed nearest matches independent full scan');
 const local=scan.worldToLocal(p.clone());
 if(Math.abs(local.length()-10)>.02){
  const inScan=local.length()<9.98;
  const inSlab=Math.abs(p.x-17)<.2&&Math.abs(p.y-2)<10&&Math.abs(p.z)<10;
  assert.equal(collision.insideAbove(p),inScan||inSlab,'containment retains both grids');
 }
 queries++;
}
const geometry=new THREE.BufferGeometry();
geometry.setAttribute('position',new THREE.Float32BufferAttribute([16,2,-1,18,2,-1,17,2,1],3));
geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
const group=new THREE.Group();group.add(new THREE.Mesh(geometry));
const f={position:new THREE.Vector3(),speed:20,targetAlt:2,pitch:0,verticalSpeed:0,state:{}};
const wingCollision=createCollision({sources:[slab]});
assert.equal(wingCollision.nearest(f.position,3.4),-1);
wingCollision.beginStep(f);
assert(wingCollision.protectObject(group,f).pushes>0,'off-body complete triangle cover still contacts');
assert(wingCollision.protectObject(group,f).displacement<.001);
console.log(JSON.stringify({passed:true,triangles:collision.triCount,queries}));
