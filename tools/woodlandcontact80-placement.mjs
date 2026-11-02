import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});const browser=await launch(),report={checks:[]};
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 report.data=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game,T=g.__three.THREE,terrain=g.__world.map.terrain,forest=g.__world.map.group.getObjectByName('forest'),coast=g.__world.map.coast.group;
  const {rim80}=await import('/src/assettrial/canopysource80-contact.js'),{createTerrainEnvelope}=await import('/src/world/collision.js');
  const envelope=createTerrainEnvelope(terrain),floor=p=>envelope.floor(new T.Vector3(p.x,-Infinity,p.z),0);
  const rockState=()=>{const a=[];coast.traverse(o=>{if(o.isMesh)a.push([o.matrixWorld.elements,o.geometry.uuid,o.material.uuid,o.material.color.toArray(),o.material.normalScale.toArray()]);});return JSON.stringify(a);};
  const original={material:terrain.material,geometry:terrain.geometry,collision:g.__world.collision,triangles:g.__world.collision.triCount,forest:Array.from(forest.instanceMatrix.array),rocks:rockState()};
  const cells=()=>h.trial.group.children.filter(o=>o.name.startsWith('woodland78-native-cell-'));
  const floors=()=>h.trial.group.getObjectByName('woodland79-floor-detail').children.filter(o=>!o.isInstancedMesh);
  const arrays=()=>floors().map(o=>[...Object.values(o.geometry.attributes).map(a=>a.array),o.material.alphaMap.image.data]);
  const gaps=()=>{
   h.trial.group.updateWorldMatrix(true,true);const all=[],cache=new Map(),matrix=new T.Matrix4(),p=new T.Vector3();
   const sample=(mesh,matrix,root)=>{
    const key=mesh.geometry.uuid+root;if(!cache.has(key))cache.set(key,rim80(mesh.geometry,root));let max=-Infinity;
    for(const v of cache.get(key)){p.copy(v).applyMatrix4(matrix);max=Math.max(max,p.y-floor(p));}all.push(max);
   };
   for(const b of cells().filter(o=>o.material.name==='fir_tree_01_trunk_b'))for(let i=0;i<b.count;i++){b.getMatrixAt(i,matrix);sample(b,matrix.clone().premultiply(b.matrixWorld),true);}
   for(const wrapper of h.trial.group.children.filter(o=>o.isGroup))wrapper.traverse(o=>{if(o.isMesh&&o.material?.name==='fir_tree_01_trunk_b')sample(o,o.matrixWorld,true);});
   const debris=h.trial.group.getObjectByName('woodland80-native-contact-clasts');
   if(debris)for(let i=0;i<debris.count;i++){debris.getMatrixAt(i,matrix);sample(debris,matrix.clone().premultiply(debris.matrixWorld),false);}
   return all;
  };
  const before=await h.load({woodland79:true});h.trial.show(true);
  const beforeArrays=arrays(),beforeCells=cells().map(b=>b.instanceMatrix.array.slice()),beforeGaps=gaps();
  const start=performance.now(),after=await h.load({woodland80:true}),loadMs=performance.now()-start;
  if(after.status!=='loaded')throw Error(after.error);h.trial.show(true);
  const afterGaps=gaps(),sameArrays=arrays().every((row,k)=>row.every((a,j)=>a.length===beforeArrays[k][j].length&&a.every((v,i)=>v===beforeArrays[k][j][i])));
  const linearXZExact=cells().every((b,k)=>b.instanceMatrix.array.every((v,i)=>i%16===13||v===beforeCells[k][i]));
  let boundsExact=true;const sphere=new T.Sphere(),matrix=new T.Matrix4();
  for(const b of cells()){if(!b.geometry.boundingSphere)b.geometry.computeBoundingSphere();for(let i=0;i<b.count;i++){b.getMatrixAt(i,matrix);sphere.copy(b.geometry.boundingSphere).applyMatrix4(matrix);boundsExact&&=sphere.center.distanceTo(b.boundingSphere.center)+sphere.radius<=b.boundingSphere.radius+1e-3;}}
  const debris=h.trial.group.getObjectByName('woodland80-native-contact-clasts');let source;coast.traverse(o=>{if(!source&&o.isMesh)source=o;});
  const sharedSource=debris.geometry===source.geometry&&debris.material===source.material,rocksExact=rockState()===original.rocks;
  const intact=terrain.geometry===original.geometry&&g.__world.collision===original.collision&&g.__world.collision.triCount===original.triangles;
  const restored=()=>terrain.material===original.material&&Array.from(forest.instanceMatrix.array).every((v,i)=>v===original.forest[i]);
  h.trial.show(false);const hideExact=restored();h.trial.dispose();h.trial.dispose();
  return {before,after,loadMs,beforeGaps,afterGaps,sameArrays,linearXZExact,boundsExact,sharedSource,rocksExact,intact,hideExact,disposeExact:restored()};
 });
 const d=report.data;assert.equal(d.beforeGaps.length,208);assert.equal(d.afterGaps.length,232);assert(d.afterGaps.every(v=>v<=-.0248));assert(d.beforeGaps.some(v=>v>.05));
 report.checks.push('actual232complete root/clast rims below rendered terrain, replacing measured floating208root assignment');
 assert(d.sameArrays);assert.deepEqual(d.before.woodland79,d.after.woodland79);report.checks.push('79floor positions/normals/UV/masks and192fern placements exact; no color/noise revision');
 assert(d.linearXZExact&&d.boundsExact);assert.deepEqual(d.before.woodland78,d.after.woodland78);
 for(let i=0;i<200;i++){const a=d.before.woodland74.actors[i],b=d.after.woodland74.actors[i];assert.deepEqual(a.original,b.original);assert(a.native.every((v,j)=>j===13||v===b.native[j]));}
 report.checks.push('all200original actors and complete source meshes retained; only native root translationY changes; all72cell bounds conservative');
 assert(d.sharedSource&&d.rocksExact&&d.intact&&d.hideExact&&d.disposeExact);report.checks.push('24complete clasts share acquired source UV/PBR; collision-owned rocks/terrain untouched; OFF/idempotent disposal exact');
 assert(d.loadMs<5000);report.checks.push('unchanged five-second load gate');report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{writeFileSync(resolve(out,'placement.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(guard);}}
