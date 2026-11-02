import assert from 'node:assert/strict';
import {openSync,readSync,closeSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import * as THREE from 'three';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]),file=resolve(process.argv[3]),provenance=JSON.parse(readFileSync(resolve(process.argv[4]),'utf8'));
mkdirSync(out,{recursive:true});const report={role:'measured existing-game feasibility, NOT a native-scene game insertion',checks:[],errors:[]},save=()=>writeFileSync(resolve(out,'feasibility.json'),JSON.stringify(report,null,2));
const fd=openSync(file,'r'),read=(offset,length)=>{const data=new Uint8Array(length);assert.equal(readSync(fd,data,0,length,offset),length);return data;};
const header=read(0,20),jsonLength=new DataView(header.buffer).getUint32(12,true),asset=JSON.parse(new TextDecoder().decode(read(20,jsonLength))),bin=28+jsonLength;
function attribute(index){
 const a=asset.accessors[index],v=asset.bufferViews[a.bufferView],components={SCALAR:1,VEC3:3}[a.type],Type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType];
 assert(components&&Type&&!a.sparse);assert(!v.byteStride||v.byteStride===components*Type.BYTES_PER_ELEMENT);
 return new THREE.BufferAttribute(new Type(read(bin+(v.byteOffset??0)+(a.byteOffset??0),a.count*components*Type.BYTES_PER_ELEMENT).buffer),components);
}
const parents=new Map();asset.nodes.forEach((n,i)=>(n.children??[]).forEach(c=>parents.set(c,i)));
function world(i){const n=asset.nodes[i],local=n.matrix?new THREE.Matrix4().fromArray(n.matrix):new THREE.Matrix4().compose(new THREE.Vector3().fromArray(n.translation??[0,0,0]),new THREE.Quaternion().fromArray(n.rotation??[0,0,0,1]),new THREE.Vector3().fromArray(n.scale??[1,1,1]));return parents.has(i)?world(parents.get(i)).multiply(local):local;}
function mesh(name){
 const i=asset.nodes.findIndex(n=>n.name===name),n=asset.nodes[i],p=asset.meshes[n.mesh].primitives[0],geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',attribute(p.attributes.POSITION));if(p.attributes.NORMAL!==undefined)geometry.setAttribute('normal',attribute(p.attributes.NORMAL));geometry.setIndex(attribute(p.indices));
 const m=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));m.name=name;m.matrixAutoUpdate=false;m.matrix.copy(world(i));m.updateMatrixWorld(true);return m;
}
const terrain=mesh('terrain_main'),water=mesh('river_water');closeSync(fd);
const cameraNode=asset.nodes.findIndex(n=>n.name==='Camera1'),sourceCamera=new THREE.Vector3().setFromMatrixPosition(world(cameraNode)),ray=new THREE.Raycaster();
function height(x,z){ray.set(new THREE.Vector3(x,1000,z),new THREE.Vector3(0,-1,0));const hit=ray.intersectObject(terrain)[0];assert(hit,'Source terrain does not cover anchor');return hit.point.y;}
const anchor=[sourceCamera.x,height(sourceCamera.x,sourceCamera.z),sourceCamera.z];
const family=rows=>Object.fromEntries([...new Set(rows.map(r=>r.family))].map(f=>[f,rows.filter(r=>r.family===f).length]));
const candidates=[8,12,16,22].map(radius=>{const rows=provenance.rows.filter(r=>Math.hypot(r.matrixBlender[0][3]-anchor[0],-r.matrixBlender[1][3]-anchor[2])<=radius);return {radius,actors:rows.length,families:family(rows),logicalTriangles:rows.reduce((n,r)=>n+r.triangles,0),rows};});
const selected=candidates.find(c=>c.families.mediumTree&&c.families.fern&&c.families.moss);assert(selected);
function trianglesInPatch(m,radius){const p=m.geometry.attributes.position,ix=m.geometry.index,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();let count=0;
 for(let i=0;i<ix.count;i+=3){a.fromBufferAttribute(p,ix.getX(i)).applyMatrix4(m.matrixWorld);b.fromBufferAttribute(p,ix.getX(i+1)).applyMatrix4(m.matrixWorld);c.fromBufferAttribute(p,ix.getX(i+2)).applyMatrix4(m.matrixWorld);
  if(Math.max(a.x,b.x,c.x)>=anchor[0]-radius&&Math.min(a.x,b.x,c.x)<=anchor[0]+radius&&Math.max(a.z,b.z,c.z)>=anchor[2]-radius&&Math.min(a.z,b.z,c.z)<=anchor[2]+radius)count++;
 }return count;
}
report.source={file,coordinateMap:'Blender(x,y,z) -> glTF/Three(x,z,-y), already baked: DO NOT rotate again',gameScale:1,scalePolicy:'native 1:1 units, no per-actor rescale or reseating',camera:sourceCamera.toArray(),terrainAnchor:anchor,waterWorldMatrix:water.matrixWorld.toArray(),terrainWorldMatrix:terrain.matrixWorld.toArray(),terrainTriangles:terrain.geometry.index.count/3,riverTriangles:water.geometry.index.count/3};
report.license={id:provenance.licenseID,url:provenance.license,official:provenance.official,archiveSHA256:provenance.originalArchiveSHA256,renderSliceSHA256:provenance.sha256};
report.candidates=candidates.map(({rows,...c})=>c);
report.smallestSurveyedCoherentSlice={...selected,selection:'smallest surveyed origin radius containing existing medium trees, fern and moss plus native river/terrain; no claim of complete large-tree canopy; whole actors retained, not new placements',terrainTrianglesOverlappingSquare:trianglesInPatch(terrain,selected.radius),riverTrianglesOverlappingSquare:trianglesInPatch(water,selected.radius),seamRing:4};
const offsets=[-selected.radius,0,selected.radius],sourceSamples=offsets.flatMap(dx=>offsets.map(dz=>({dx,dz,sourceY:height(anchor[0]+dx,anchor[2]+dz)})));
save();const browser=await launch();
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});page.on('pageerror',e=>report.errors.push(e.stack));
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});await page.waitForFunction('window.__canopy64',{timeout:90000});
 report.game=await page.evaluate(async samples=>{
  const entry=__canopy64,g=entry.game,w=g.__world,c=w.collision;
  const baseline={trialAbsent:!entry.trial,collisionTriangles:c.triCount,collisionComponents:c.componentCount};
  const state=await entry.load({woodland107:true});if(state.status!=='loaded')throw Error(state.error);
  entry.show(true);
  const active={status:state.status,showing:state.showing,collisionTriangles:c.triCount,replacement:structuredClone(state.woodland107.replacement)};
  const {triangleSampler97}=await import('/src/assettrial/canopysource97-understory.js'),height=triangleSampler97(w.map.terrain),target=[23,height(23,588),588];
  const ground=samples.map(s=>({...s,gameX:target[0]+s.dx,gameZ:target[2]+s.dz,gameTriangleY:height(target[0]+s.dx,target[2]+s.dz),mapHeightY:g.__ground(target[0]+s.dx,target[2]+s.dz)}));
  entry.show(false);const hidden={showing:entry.trial.state.showing,collisionTriangles:c.triCount,sameCollisionObject:c===w.collision};
  entry.dispose();return {baseline,active,hidden,target,ground,disposed:entry.trial.state.status,terrainMatrix:w.map.terrain.matrixWorld.toArray(),interfaces:{ground:'__ground -> map.heightAt (not identical to rendered triangles)',terrain:'__world.map.terrain',solids:'__world.collision (retain object identity)',factory:'__createCanopy64({woodland107:true,...})',play:'__resume / __pause; existing iframe Play game control'}};
 },sourceSamples);
 const target=report.game.target,translation=target.map((n,i)=>n-anchor[i]),matrix=new THREE.Matrix4().makeTranslation(...translation);
 report.transform={sourceTerrainAnchor:anchor,targetTerrainAnchor:target,scale:1,yaw:0,translation,matrixColumnMajor:matrix.toArray(),formula:'pGame=T*pGLTF; instanceGame=T*C*instanceBlender*inverse(C); C maps(x,y,z) to(x,z,-y)'};
 report.game.ground.forEach(s=>{s.transformedSourceY=s.sourceY+translation[1];s.heightMismatch=s.transformedSourceY-s.gameTriangleY;});
 const mismatches=report.game.ground.map(s=>s.heightMismatch);report.terrainMismatch={minimum:Math.min(...mismatches),maximum:Math.max(...mismatches),samples:mismatches.length,consequence:'Cannot overlay native river/terrain on existing game terrain. Must replace matching render AND terrain-envelope triangles and stitch a transition ring atomically.'};
 assert(report.game.baseline.trialAbsent);assert(report.game.active.showing&&report.game.active.replacement.active);assert.equal(report.game.active.collisionTriangles,report.game.active.replacement.collisionAfter);assert(report.game.hidden.sameCollisionObject);assert.equal(report.game.hidden.collisionTriangles,report.game.baseline.collisionTriangles);assert.equal(report.game.disposed,'disposed');assert.equal(report.errors.length,0);
 report.checks.push('source axis/world transforms and native geometry read without source writes','minimum surveyed coherent exact-instance manifest','existing107 boots in actual game and hides/restores original collision identity/count','actual game triangle heights sampled at nine native-patch anchors');
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{save();await browser.close();terrain.geometry.dispose();terrain.material.dispose();water.geometry.dispose();water.material.dispose();console.log(JSON.stringify({pass:report.pass,error:report.error,checks:report.checks,transform:report.transform,mismatch:report.terrainMismatch,candidates:report.candidates}));}
process.exit(process.exitCode??0);
