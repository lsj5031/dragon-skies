import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ownTile105,metricRepeat105} from '../src/assettrial/canopysource105-tile.js';
const base=new URL('../',import.meta.url),meta=JSON.parse(readFileSync(new URL('public/woodland105/PROVENANCE.json',base)));
for(const f of meta.files){const b=readFileSync(new URL(f.file,base));assert.equal(b.length,f.bytes);for(const algo of ['md5','sha256'])assert.equal(createHash(algo).update(b).digest('hex'),f[algo]);}
const rocks=new THREE.Group(),geometry=new THREE.BoxGeometry(),old=new THREE.MeshStandardMaterial(),maps=Array.from({length:3},()=>new THREE.Texture({width:1024,height:1024})),resources=new Set();
maps[0].colorSpace=THREE.SRGBColorSpace;
for(const [x,z,s] of [[60,588,24],[116,568,16],[10,560,14]]){const root=new THREE.Group();root.position.set(x,0,z);root.scale.setScalar(s);root.rotation.y=.3;root.add(new THREE.Mesh(geometry,old));rocks.add(root);}
rocks.updateWorldMatrix(true,true);
const snapshot=rocks.children.map(r=>({mesh:r.children[0],matrix:r.children[0].matrixWorld.clone(),attributes:Object.entries({...geometry.attributes,index:geometry.index}).map(([k,a])=>[k,a,Array.from(a.array)])}));
assert(Math.abs(metricRepeat105(snapshot[0].mesh).repeat-24/27)<1e-12);
assert(Math.abs(metricRepeat105(snapshot[2].mesh).repeat-14/27)<1e-12);
const owner=ownTile105(rocks,maps,resources);assert(snapshot.every(r=>r.mesh.material===old));
owner.show(true);owner.show(true);
for(const [i,r] of snapshot.entries()){
 assert.equal(r.mesh.geometry,geometry);assert(r.mesh.matrixWorld.equals(r.matrix));
 for(const [k,a,v] of r.attributes){assert.equal(k==='index'?geometry.index:geometry.attributes[k],a);assert.deepEqual(Array.from(a.array),v);}
 if(i===1){assert.equal(r.mesh.material,old);continue;}
 const m=r.mesh.material;assert.equal(m.name,'woodland105-tileable-rock-face-03');assert.equal(m.metalness,0);assert.equal(m.color.getHex(),0xffffff);assert.equal(m.aoMap,m.roughnessMap);
 for(const [j,t] of [m.map,m.normalMap,m.roughnessMap].entries()){assert.equal(t.source,maps[j].source);assert.equal(t.wrapS,THREE.RepeatWrapping);assert(Math.abs(t.repeat.x-(i===0?24:14)/27)<1e-12);}
}
assert.equal(resources.size,8);
owner.show(false);assert(snapshot.every(r=>r.mesh.material===old));owner.show(true);owner.dispose();owner.dispose();owner.show(true);assert(snapshot.every(r=>r.mesh.material===old));
assert.throws(()=>ownTile105(rocks,[],new Set()));assert(snapshot.every(r=>r.mesh.material===old));
assert.throws(()=>metricRepeat105(snapshot[0].mesh,0));
let disposals=0;for(const r of resources){r.addEventListener('dispose',()=>disposals++);r.dispose();}assert.equal(disposals,8);
console.log(JSON.stringify({pass:true,sourceFiles:3,sourceBytes:meta.files.reduce((n,f)=>n+f.bytes,0),md5AndSHA256Exact:true,nativeTileMeters:27,analyticScale24And14Exact:true,twoInsideOneOutsideExact:true,geometryAllAttributesUVIndexAndMatricesExact:true,sharedImagesIndependentTransforms:true,repeatHideReshowDisposeLateShow:true,invalidSourceRejectedWithoutMutation:true,extraTriangles:0,extraGeometryBytes:0,scope:'CPU ownership/metric mapping; actual PBR/GL lifecycle separately'}));
