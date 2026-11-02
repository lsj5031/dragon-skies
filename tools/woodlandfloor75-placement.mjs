import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});const browser=await launch(),report={checks:[]};
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5349/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 report.data=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game,T=g.__three.THREE,f=g.__world.map.group.getObjectByName('forest'),terrain=g.__world.map.terrain,coast=g.__world.map.coast.group;
  const original={material:terrain.material,geometry:terrain.geometry,collision:g.__world.collision,triangles:g.__world.collision.triCount,forest:Array.from(f.instanceMatrix.array)};
  const rockState=()=>{const a=[];coast.traverse(o=>{if(o.isMesh)a.push({matrix:o.matrixWorld.elements.slice(),geometry:o.geometry.uuid,material:o.material.uuid,color:o.material.color.toArray(),normalScale:o.material.normalScale.toArray()});});return JSON.stringify(a);};
  const rocksBefore=rockState(),before=await h.load({woodland74:true});h.trial.show(true);const baselineMatrix=Array.from(f.instanceMatrix.array);
  const start=performance.now(),after=await h.load({woodland75:true}),loadMs=performance.now()-start;if(after.status!=='loaded')throw Error(after.error);
  h.trial.show(true);const matrixEqual=JSON.stringify(baselineMatrix)===JSON.stringify(Array.from(f.instanceMatrix.array));
  const details=h.trial.group.getObjectByName('woodland75-floor-detail'),floors=details.children.filter(o=>!o.isInstancedMesh),batches=details.children.filter(o=>o.isInstancedMesh);
  const source=terrain.geometry,p=source.attributes.position,idx=source.index,triangles=new Set(),bounds=after.woodland75.bounds;
  for(let i=0;i<idx.count;i+=3){
   const ids=[0,1,2].map(k=>idx.getX(i+k)),xs=ids.map(j=>p.getX(j)),zs=ids.map(j=>p.getZ(j));
   if(Math.max(...xs)<bounds.minX||Math.min(...xs)>bounds.maxX||Math.max(...zs)<bounds.minZ||Math.min(...zs)>bounds.maxZ)continue;
   triangles.add(JSON.stringify(ids.flatMap(j=>[p.getX(j),p.getY(j),p.getZ(j),source.attributes.normal.getX(j),source.attributes.normal.getY(j),source.attributes.normal.getZ(j)])));
  }
  const layers=floors.map(o=>{
   const a=o.geometry.attributes,p=a.position,n=a.normal;let exact=true;
   for(let i=0;i<p.count;i+=3)exact&&=triangles.has(JSON.stringify([0,1,2].flatMap(k=>[p.getX(i+k),p.getY(i+k),p.getZ(i+k),n.getX(i+k),n.getY(i+k),n.getZ(i+k)])));
   const m=o.material,tex=m.alphaMap,image=tex.image;let boundaryZero=true;
   for(let j=0;j<image.width;j++)for(const index of [j,(image.height-1)*image.width+j,j*image.width,j*image.width+image.width-1])boundaryZero&&=image.data[index*4+1]===0;
   return {name:o.name,exact,boundaryZero,triangles:p.count/3,alphaChannel:tex.channel,uv1:a.uv1.count===p.count,
    ordinaryPBR:m.isMeshStandardMaterial&&!Object.hasOwn(m,'onBeforeCompile'),maps:!!(m.map&&m.normalMap&&m.aoMap&&m.roughnessMap&&m.metalnessMap),depthWrite:m.depthWrite,renderOrder:o.renderOrder};
  });
  const roots=[];details.updateMatrixWorld(true);
  for(let k=0;k<batches.length;k++){
   const b=batches[k],selected=after.woodland75.placements.filter((_,i)=>i%batches.length===k),p=b.geometry.attributes.position;
   for(let j=0;j<b.count;j++){const m=new T.Matrix4();b.getMatrixAt(j,m);m.premultiply(b.matrixWorld);const e=m.elements;let min=Infinity;
    for(let v=0;v<p.count;v++)min=Math.min(min,e[1]*p.getX(v)+e[5]*p.getY(v)+e[9]*p.getZ(v)+e[13]);
    roots.push({x:selected[j].x,z:selected[j].z,min,ground:g.__ground(selected[j].x,selected[j].z)});
   }
  }
  const intact=terrain.geometry===original.geometry&&g.__world.collision===original.collision&&g.__world.collision.triCount===original.triangles;
  const restored=()=>terrain.material===original.material&&JSON.stringify(Array.from(f.instanceMatrix.array))===JSON.stringify(original.forest);
  h.trial.show(false);const hideExact=restored();h.trial.dispose();
  return {before,after,loadMs,matrixEqual,layers,roots,batches:batches.map(b=>({count:b.count,matrixBytes:b.instanceMatrix.array.byteLength})),intact,hideExact,disposeExact:restored(),rocksExact:rockState()===rocksBefore};
 });
 const d=report.data,s=d.after.woodland75;
 assert.deepEqual(d.before.woodland74,d.after.woodland74);assert.deepEqual(d.before.placements,d.after.placements);assert(d.matrixEqual);
 report.checks.push('exact200native tree74 actor assignments/transforms and all inherited near/fern placements unchanged');
 assert.equal(d.layers.length,2);assert(d.layers.every(l=>l.exact&&l.boundaryZero&&l.alphaChannel===1&&l.uv1&&l.ordinaryPBR&&l.maps&&!l.depthWrite&&l.renderOrder===0));
 assert(d.layers.every(l=>l.triangles===224));report.checks.push('two standard PBR layers copy every terrain triangle/normal exactly; bounded masks zero at boundary; no new custom shader');
 assert.equal(s.plants,192);assert.equal(d.roots.length,192);assert.equal(d.batches.length,4);assert(d.batches.every(b=>b.count===48&&b.matrixBytes===3072));
 for(const r of d.roots)assert(Math.abs(r.min-(r.ground-.035))<5e-5);
 assert(s.contacts.length>0);assert.equal(s.placements.filter(p=>p.rockContact).length,96);
 assert(s.placements.every(p=>p.x>=s.bounds.minX&&p.x<=s.bounds.maxX&&p.z>=s.bounds.minZ&&p.z<=s.bounds.maxZ));
 assert.equal(s.extraTriangles,s.fernTriangles+448);assert.equal(d.after.triangles,12087896+s.extraTriangles);
 report.checks.push('192actual native understory plants in four shared batches;96at sampled rock contacts; actual instance vertices root on terrain; pinned measured geometry budget');
 assert(d.intact&&d.hideExact&&d.disposeExact&&d.rocksExact);report.checks.push('original terrain geometry/collision and all rock geometry/materials/transforms exact; OFF/dispose restore every original forest matrix/material');
 assert(d.loadMs<5000);report.checks.push('unchanged five-second load gate');report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{writeFileSync(resolve(out,'placement.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(guard);}
}
