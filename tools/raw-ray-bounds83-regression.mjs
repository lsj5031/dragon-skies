import assert from 'node:assert/strict';
import * as T from 'three';
import {withRawRayBounds} from './raw-ray-bounds83.mjs';
const geometry=new T.PlaneGeometry(2,2),material=new T.MeshBasicMaterial({side:T.DoubleSide});
const mesh=new T.InstancedMesh(geometry,material,2),group=new T.Group();
group.add(mesh);mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(-3,0,0));
mesh.setMatrixAt(1,new T.Matrix4().makeScale(-1,1,1));group.updateMatrixWorld(true);
const ray=new T.Raycaster(),original=T.Mesh.prototype.raycast,checks=[];
const hits=()=>ray.intersectObjects([group],true).map(h=>({distance:h.distance,face:h.faceIndex,instance:h.instanceId,point:h.point.toArray()}));
function check(name,x,z,dz,near=0,far=10) {
  ray.set(new T.Vector3(x,0,z),new T.Vector3(0,0,dz));ray.near=near;ray.far=far;
  const before=geometry.boundingBox,raw=hits(),bounded=withRawRayBounds([group],hits);
  assert.deepEqual(bounded,raw,name);assert.equal(geometry.boundingBox,before);
  assert.equal(T.Mesh.prototype.raycast,original);checks.push({name,hits:raw.length});
  return raw.length;
}
assert(check('mirrored front',0,2,-1));assert(check('translated',-3,2,-1));
assert(!check('outside bounds',7,2,-1));assert(!check('far',0,2,-1,0,1));
assert(!check('near',0,2,-1,3));
material.side=T.FrontSide;assert(!check('back cull',0,-2,1));
material.side=T.BackSide;assert(check('back side',0,-2,1));material.side=T.DoubleSide;
geometry.setDrawRange(0,0);assert(!check('draw range',0,2,-1));geometry.setDrawRange(0,Infinity);
const box=geometry.boundingBox;
assert.throws(()=>withRawRayBounds([group],()=>{throw Error('query failed');}),/query failed/);
assert.equal(geometry.boundingBox,box);
const p=geometry.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+10);
p.needsUpdate=true;geometry.computeBoundingSphere();mesh.boundingSphere=null;
assert(check('fresh mutated positions',7,2,-1));assert(!check('old position empty',0,2,-1));
geometry.computeBoundingBox();const existing=geometry.boundingBox;
check('existing bound preserved',7,2,-1);assert.equal(geometry.boundingBox,existing);
const skinny=new T.Mesh(new T.PlaneGeometry(200,.02),material);
skinny.updateMatrixWorld(true);ray.set(new T.Vector3(0,20,2),new T.Vector3(0,0,-1));ray.near=0;ray.far=10;
const triangle=T.Ray.prototype.intersectTriangle;let triangleTests=0;
T.Ray.prototype.intersectTriangle=function(...args){triangleTests++;return triangle.apply(this,args);};
let rawWork,boundedWork;
try{
 assert.equal(ray.intersectObject(skinny).length,0);rawWork=triangleTests;triangleTests=0;
 const prepare=process.argv[2]==='no-bounds-mutant'?(_sources,query)=>query():withRawRayBounds;
 assert.equal(prepare([skinny],()=>ray.intersectObject(skinny)).length,0);boundedWork=triangleTests;
}finally{T.Ray.prototype.intersectTriangle=triangle;}
assert(rawWork>0&&boundedWork<rawWork,'conservative bound removes actual impossible triangle work');
assert.equal(skinny.geometry.boundingBox,null);skinny.geometry.dispose();
geometry.dispose();material.dispose();console.log(JSON.stringify({status:'PASS',checks,throwRestoration:true,rawMethodsUnchanged:true}));
