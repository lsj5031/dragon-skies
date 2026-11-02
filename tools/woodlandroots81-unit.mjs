import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {partitionRoot81,adaptRoot81} from '../src/assettrial/canopysource81-roots.js';
function trunk(path){
  const b=readFileSync(new URL('../'+path,import.meta.url)),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n);
  const primitive=j.meshes[0].primitives.find(p=>j.materials[p.material].name==='fir_tree_01_trunk_b');
  const attribute=id=>{
    const a=j.accessors[id],view=j.bufferViews[a.bufferView],size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],offset=bin.byteOffset+view.byteOffset+(a.byteOffset??0);
    const Type=a.componentType===5126?Float32Array:a.componentType===5125?Uint32Array:Uint16Array;
    return new THREE.BufferAttribute(new Type(bin.buffer,offset,a.count*size).slice(),size);
  };
  const g=new THREE.BufferGeometry();for(const [key,name] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])g.setAttribute(name,attribute(primitive.attributes[key]));g.setIndex(attribute(primitive.indices));return g;
}
for(const path of ['public/canopysource64/fir_b_author_lod1.glb','public/woodlandlod69/fir_b_author_lod2.glb']){
 test('acquired lower-root fit retains flare, UV and exact upper seam: '+path,()=>{
  const source=trunk(path),original=source.attributes.position.array.slice(),t=partitionRoot81(source);
  assert.equal(t.lowerTriangles+t.upperTriangles,t.originalTriangles);assert.deepEqual(source.attributes.position.array,original);
  for(const name of ['position','normal','uv'])assert.equal(t.upper.attributes[name],source.attributes[name]);
  for(const floor of [()=>4,p=>4+.3*(p.x-24)-.2*(p.z-584)]){
   const m=new THREE.Matrix4().makeRotationY(1.3);m.setPosition(24,4.1,584);
   const a=adaptRoot81(t,m,floor),p=a.geometry.attributes.position,old=t.lower.attributes.position;
   assert(a.flareVertices>0);assert(a.maximumFlareHeight>.025);assert.deepEqual(a.geometry.attributes.uv.array,t.lower.attributes.uv.array);
   for(let i=0;i<p.count;i++)if(old.getY(i)>=1)for(const key of ['position','normal'])for(let k=0;k<3;k++)assert.equal(a.geometry.attributes[key].getComponent(i,k),t.lower.attributes[key].getComponent(i,k));
   for(const v of t.rim){
    let best=-1,d=Infinity;for(let i=0;i<old.count;i++){const q=new THREE.Vector3().fromBufferAttribute(old,i).distanceToSquared(v);if(q<d){d=q;best=i;}}
    const q=new THREE.Vector3().fromBufferAttribute(p,best).applyMatrix4(m);assert(Math.abs(q.y-floor(q)+.025)<1e-4);
   }
   assert([...a.geometry.attributes.normal.array].every(Number.isFinite));a.geometry.dispose();
  }
  t.upper.dispose();t.lower.dispose();source.dispose();
 });
}
test('unsupported terrain adaptation fails closed',()=>{
 const s=trunk('public/woodlandlod69/fir_b_author_lod2.glb'),t=partitionRoot81(s);
 assert.throws(()=>adaptRoot81(t,new THREE.Matrix4(),()=>-Infinity));
});
