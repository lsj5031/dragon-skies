// Optional regeneration recipe. Tests use the checked-in reduced fixture.
// Inputs: full continuous row76 snapshot, before/after ray tapes, output JSON.
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {withRawRayBounds} from './raw-ray-bounds83.mjs';
const [snapshot,before,after,output]=process.argv.slice(2);
const inputText=readFileSync(snapshot,'utf8'),input=JSON.parse(inputText);
const tapes=[before,after].map(p=>JSON.parse(readFileSync(p,'utf8')));
const cover=new T.Box3(),rays=new Map();
for(const ray of tapes.flat()){
 assert(Number.isFinite(ray.far));
 cover.expandByPoint(new T.Vector3().fromArray(ray.origin));
 cover.expandByPoint(new T.Vector3().fromArray(ray.direction).multiplyScalar(ray.far).add(new T.Vector3().fromArray(ray.origin)));
 const key=JSON.stringify([ray.origin,ray.direction,ray.near,ray.far]);
 if(rays.has(key))assert.equal(rays.get(key).blocked,ray.blocked);else rays.set(key,ray);
}
cover.expandByScalar(1e-6);
const buckets=new Map(),triBox=new T.Box3(),instance=new T.Matrix4();
let originalTriangles=0,retainedTriangles=0;
for(const object of input.scene.objects){
 const g=input.scene.geometries[object.geometry],base=new T.Matrix4().fromArray(object.matrix);
 const count=g.index?.length??g.position.length/3,start=g.drawRange.start,end=Math.min(count,start+(g.drawRange.count??Infinity));
 for(let n=0;n<(object.count??1);n++){
  const matrix=base.clone();
  if(object.instances)matrix.multiply(instance.fromArray(object.instances,n*16));
  for(let i=start;i<end;i+=3){
   originalTriangles++;
   const sides=Array.isArray(object.sides)?g.groups.filter(k=>i>=k.start&&i<k.start+k.count).map(k=>object.sides[k.materialIndex]):[object.sides];
   if(!sides.some(s=>s!==null&&s!==undefined))continue;
   const vertices=[0,1,2].map(k=>new T.Vector3().fromArray(g.position,3*(g.index?g.index[i+k]:i+k)).applyMatrix4(matrix));
   triBox.setFromPoints(vertices);if(!triBox.intersectsBox(cover))continue;
   if(matrix.determinant()<0)[vertices[1],vertices[2]]=[vertices[2],vertices[1]];
   for(const side of sides){
    if(side===null||side===undefined)continue;
    const key=side+':'+object.layers;
    if(!buckets.has(key))buckets.set(key,{side,layers:object.layers,position:[]});
    for(const v of vertices)buckets.get(key).position.push(v.x,v.y,v.z);
    retainedTriangles++;
   }
  }
 }
}
const identity=new T.Matrix4().toArray(),geometries=[],objects=[];
for(const bucket of buckets.values()){
 objects.push({name:'conservative-fixture-region',geometry:geometries.length,matrix:identity,
  instances:null,count:null,sides:bucket.side,layers:bucket.layers});
 geometries.push({position:bucket.position,index:null,groups:[],drawRange:{start:0,count:null}});
}
const result={...input,scene:{geometries,objects},queryBounds:{min:cover.min.toArray(),max:cover.max.toArray()},
 provenance:{snapshotSha256:createHash('sha256').update(inputText).digest('hex'),time:input.time,
  originalTriangles,retainedTriangles,uniqueRayCount:rays.size,
  reduction:'Retain every triangle whose world AABB intersects the conservative union of all full-scene query segments. Preserve material sides and reflected winding. Tests reject queries leaving this coverage.'}};
function world(scene){
 const root=new T.Group(),geos=scene.geometries.map(s=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float64Array(s.position),3));
  if(s.index)g.setIndex(s.index);for(const v of s.groups)g.addGroup(v.start,v.count,v.materialIndex);
  g.setDrawRange(s.drawRange.start,s.drawRange.count??Infinity);return g;
 });
 for(const s of scene.objects){
  const mat=Array.isArray(s.sides)?s.sides.map(side=>side===null?undefined:new T.MeshBasicMaterial({side})):new T.MeshBasicMaterial({side:s.sides});
  const mesh=s.instances?new T.InstancedMesh(geos[s.geometry],mat,s.instances.length/16):new T.Mesh(geos[s.geometry],mat);
  if(s.instances){mesh.instanceMatrix.array.set(s.instances);mesh.count=s.count;}
  mesh.matrixAutoUpdate=false;mesh.matrix.fromArray(s.matrix);mesh.layers.mask=s.layers;root.add(mesh);
 }
 root.updateMatrixWorld(true);return root;
}
const full=world(input.scene),reduced=world(result.scene),caster=new T.Raycaster();
let comparisons=0;
withRawRayBounds([full,reduced],()=>{for(const r of rays.values()){
 caster.set(new T.Vector3().fromArray(r.origin),new T.Vector3().fromArray(r.direction));caster.near=r.near;caster.far=r.far;
 const original=caster.intersectObject(full,true).length>0,small=caster.intersectObject(reduced,true).length>0;
 assert.equal(original,r.blocked,'captured index answer equals independent full raw oracle');
 assert.equal(small,original,'reduced and full raw intersection answers agree exactly');comparisons++;
}});
result.provenance.rawComparisons=comparisons;result.provenance.rawMismatches=0;
writeFileSync(output,JSON.stringify(result));
for(const root of[full,reduced])root.traverse(o=>{
 if(!o.isMesh)return;o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose();
});
console.log(JSON.stringify({originalBytes:inputText.length,fixtureBytes:JSON.stringify(result).length,...result.provenance}));
