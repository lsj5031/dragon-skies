import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch(),report={checks:[],states:[]};
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5349/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 await page.evaluate(()=>{const g=__canopy64.game;window.original74={
  matrices:Array.from(g.__world.map.group.getObjectByName('forest').instanceMatrix.array),
  material:g.__world.map.terrain.material,geometry:g.__world.map.terrain.geometry,collision:g.__world.collision,triangles:g.__world.collision.triCount};});
 for(const candidate of [false,true])report.states.push(await page.evaluate(async candidate=>{
  const h=__canopy64,g=h.game,T=g.__three.THREE,f=g.__world.map.group.getObjectByName('forest'),start=performance.now();
  const state=await h.load(candidate?{woodland74:true}:{woodland72:true}),loadMs=performance.now()-start;
  if(state.status!=='loaded')throw Error(state.error);
  const exact=()=>JSON.stringify(Array.from(f.instanceMatrix.array))===JSON.stringify(original74.matrices)&&g.__world.map.terrain.material===original74.material;
  const offExact=exact(),expected=[],resources=new Set(),batches=[];
  for(let i=0;i<f.count;i++){const x=original74.matrices[i*16+12],z=original74.matrices[i*16+14];
   if(x>=-170&&x<=100&&z>=390&&z<=650)expected.push(i);
  }
  h.trial.group.traverse(o=>{
   if(o.isInstancedMesh)resources.add(o);if(o.geometry)resources.add(o.geometry);
   for(const m of [o.material].flat().filter(Boolean)){resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);}
  });
  const rootMin=candidate?Array(state.woodland74.backgroundTrees).fill(Infinity):[];
  h.trial.group.updateMatrixWorld(true);
  for(const b of h.trial.group.children.filter(o=>o.isInstancedMesh)){
   const source={material:b.material.name,triangles:b.geometry.index.count/3,
    attributes:Object.fromEntries(Object.entries(b.geometry.attributes).map(([k,v])=>[k,[v.count,v.itemSize,v.array.byteLength]])),
    maps:!!(b.material.map&&b.material.normalMap&&b.material.roughnessMap)};
   batches.push({count:b.count,matrixBytes:b.instanceMatrix.array.byteLength,source});
   if(candidate)for(let j=0;j<b.count;j++){
    const m=new T.Matrix4();b.getMatrixAt(j,m);m.premultiply(b.matrixWorld);
    const p=b.geometry.attributes.position,e=m.elements;
    for(let v=0;v<p.count;v++)rootMin[j]=Math.min(rootMin[j],e[1]*p.getX(v)+e[5]*p.getY(v)+e[9]*p.getZ(v)+e[13]);
   }
  }
  h.trial.show(true);const changed=[],outside=[],retained=[];
  for(let i=0;i<f.count;i++){
   const a=original74.matrices.slice(i*16,i*16+16),b=Array.from(f.instanceMatrix.array.slice(i*16,i*16+16));
   if(JSON.stringify(a)!==JSON.stringify(b)){changed.push(i);if(!expected.includes(i))outside.push(i);}
   else retained.push(i);
  }
  const collisionExact=g.__world.collision===original74.collision&&g.__world.collision.triCount===original74.triangles&&g.__world.map.terrain.geometry===original74.geometry;
  h.trial.show(false);const hiddenExact=exact();h.trial.dispose();
  return {candidate,state,loadMs,expected,changed,outside,retained,offExact,hiddenExact,disposedExact:exact(),collisionExact,resources:resources.size,batches,rootMin,
   occupancy:{originalActors:f.count,parcelOriginalActors:expected.length,parcelCoarseVisible:expected.filter(i=>retained.includes(i)).length,parcelNative:candidate?state.woodland74.backgroundTrees:null}};
 },candidate));
 const [a,b]=report.states,n=b.state.woodland74.backgroundTrees;
 assert.deepEqual(b.state.woodland74.bounds,{minX:-170,maxX:100,minZ:390,maxZ:650});
 assert(n>151&&n<=240);assert.deepEqual(b.expected,b.state.woodland74.indices);assert.deepEqual(b.changed,b.expected);assert.equal(b.outside.length,0);
 assert.equal(b.occupancy.parcelCoarseVisible,0);assert.equal(b.occupancy.parcelNative,n);assert.equal(b.retained.length,b.occupancy.originalActors-n);
 report.checks.push('exact bounded world parcel: every selected original actor has one native instance; no lost occupancy or unrelated forest change');
 assert.deepEqual(b.state.placements,a.state.placements);assert.equal(b.resources,a.resources);
 assert.deepEqual(b.batches.map(v=>v.source),a.batches.map(v=>v.source));
 assert.equal(b.batches.length,4);assert(b.batches.every(v=>v.count===n&&v.matrixBytes===n*64&&v.source.maps));
 assert.equal(b.batches.reduce((s,v)=>s+v.source.triangles,0),54927);assert.equal(b.state.triangles,1102496+n*54927);
 report.checks.push('same eight nearLOD1 and48ferns; unchanged source geometry/UV/PBR in four shared nativeLOD2 batches; exact measured triangle/matrix budget');
 const linear=[0,1,2,3,4,5,6,7,8,9,10,11,12,14,15];
 for(const [j,actor] of b.state.woodland74.actors.entries()){
  for(const k of linear)assert.equal(actor.native[k],actor.original[k]);
  assert(Math.abs(actor.ground-.02-actor.rootY)<1e-8);
  assert(Math.abs(b.rootMin[j]-(actor.ground-.02))<5e-5);
 }
 assert(b.state.woodland74.actors.some(v=>v.original[14]>=570));
 assert(b.state.woodland74.actors.some(v=>v.original[14]<500));
 for(const id of [3,395,422,730])assert(b.state.woodland74.indices.includes(id));
 report.checks.push('actual offending source IDs replaced across foreground/midground; original XZ/full linear scales preserved; actual GPU matrices root source vertices on original terrain');
 assert(a.offExact&&b.offExact&&a.hiddenExact&&b.hiddenExact&&a.disposedExact&&b.disposedExact);
 assert(a.collisionExact&&b.collisionExact);
 report.checks.push('exact OFF/hide/dispose matrices and terrain material; unchanged collision object/triangles/terrain geometry; passable foliage unchanged');
 assert(a.loadMs<5000&&b.loadMs<5000);report.checks.push('original five-second load gate retained');
 report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 writeFileSync(resolve(out,'occupancy.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
 try{await browser.close();}finally{clearTimeout(guard);}
}
