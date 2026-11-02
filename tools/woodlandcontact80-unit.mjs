import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {rim80,seat80} from '../src/assettrial/canopysource80-contact.js';
function trunk(path){
  const b=readFileSync(new URL('../'+path,import.meta.url)),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n);
  const primitive=j.meshes[0].primitives.find(p=>j.materials[p.material].name==='fir_tree_01_trunk_b');
  const attribute=id=>{
    const a=j.accessors[id],view=j.bufferViews[a.bufferView],size=a.type==='VEC3'?3:1,offset=bin.byteOffset+view.byteOffset+(a.byteOffset??0);
    const Type=a.componentType===5126?Float32Array:a.componentType===5125?Uint32Array:Uint16Array;
    return new THREE.BufferAttribute(new Type(bin.buffer,offset,a.count*size).slice(),size);
  };
  const g=new THREE.BufferGeometry();g.setAttribute('position',attribute(primitive.attributes.POSITION));g.setIndex(attribute(primitive.indices));return g;
}
for(const [path,count] of [['public/canopysource64/fir_b_author_lod1.glb',344],['public/woodlandlod69/fir_b_author_lod2.glb',281]]){
  test('complete acquired root rim on flat and sloping actual-support surfaces: '+path,()=>{
    const g=trunk(path),bytes=Buffer.from(g.attributes.position.array.buffer).toString('base64'),rim=rim80(g,true);
    assert.equal(rim.length,count);assert(rim.every(v=>v.y<.2));assert.equal(Buffer.from(g.attributes.position.array.buffer).toString('base64'),bytes);
    for(const floor of [()=>4,p=>4+p.x*.6-p.z*.25]){
      const m=new THREE.Matrix4().makeRotationY(1.3);m.setPosition(24,4.1,584);
      const seat=seat80(rim,m,floor);m.elements[13]+=seat.delta;
      const gaps=rim.map(v=>{const p=v.clone().applyMatrix4(m);return p.y-floor(p);});
      assert(Math.abs(Math.max(...gaps)+.025)<1e-10);assert(gaps.every(v=>v<=-.024999));
      // The old single-lowest-tip assignment cannot satisfy this whole-rim gate.
      assert(seat.before>0);assert(seat.delta<0);
    }
  });
}
test('missing native boundary and unsupported terrain fail closed',()=>{
  const g=new THREE.BoxGeometry();assert.throws(()=>rim80(g));g.dispose();
  assert.throws(()=>seat80([new THREE.Vector3()],new THREE.Matrix4(),()=>-Infinity));
});
