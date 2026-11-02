import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});const browser=await launch(),report={checks:[]};
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 report.data=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game,T=g.__three.THREE,terrain=g.__world.map.terrain,forest=g.__world.map.group.getObjectByName('forest'),coast=g.__world.map.coast.group;
  const {partitionRoot81}=await import('/src/assettrial/canopysource81-roots.js'),{createTerrainEnvelope}=await import('/src/world/collision.js');
  const e=createTerrainEnvelope(terrain),floor=p=>e.floor(new T.Vector3(p.x,-Infinity,p.z),0);
  const original={material:terrain.material,geometry:terrain.geometry,collision:g.__world.collision,triangles:g.__world.collision.triCount,forest:forest.instanceMatrix.array.slice()};
  const rocks=()=>{const a=[];coast.traverse(o=>{if(o.isMesh)a.push([o.matrixWorld.elements,o.geometry.uuid,o.material.uuid]);});return JSON.stringify(a);},rockBefore=rocks();
  const cells=()=>h.trial.group.children.filter(o=>o.name.startsWith('woodland78-native-cell-'));
  const floors=()=>h.trial.group.getObjectByName('woodland79-floor-detail').children.filter(o=>!o.isInstancedMesh);
  const floorArrays=()=>floors().map(o=>[...Object.values(o.geometry.attributes).map(a=>a.array),o.material.alphaMap.image.data]);
  const before=await h.load({woodland79:true});h.trial.show(true);const matrices=cells().map(b=>b.instanceMatrix.array.slice()),oldFloors=floorArrays();
  const nativeSource=cells().find(b=>b.material.name==='fir_tree_01_trunk_b').geometry;let nearSource;
  for(const w of h.trial.group.children.filter(o=>o.isGroup))w.traverse(o=>{if(o.material?.name==='fir_tree_01_trunk_b')nearSource=o.geometry;});
  const templates={native:partitionRoot81(nativeSource),near:partitionRoot81(nearSource)};
  const start=performance.now(),after=await h.load({woodland81:true}),loadMs=performance.now()-start;if(after.status!=='loaded')throw Error(after.error);h.trial.show(true);h.trial.group.updateWorldMatrix(true,true);
  const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
  const matricesExact=cells().every((b,i)=>same(b.instanceMatrix.array,matrices[i])),floorExact=floorArrays().every((r,i)=>r.every((a,j)=>same(a,oldFloors[i][j])));
  const upperExact=cells().filter(b=>b.material.name==='fir_tree_01_trunk_b').every(b=>same(b.geometry.index.array,templates.native.upper.index.array)&&Object.keys(b.geometry.attributes).every(k=>same(b.geometry.attributes[k].array,templates.native.upper.attributes[k].array)));
  const roots=h.trial.group.children.filter(o=>o.name.startsWith('woodland81-acquired-root-')),stats=[];
  let ownedAttributeBytes=0;
  for(const root of roots){
   const kind=root.name.includes('-native-')?'native':'near',t=templates[kind],p=root.geometry.attributes.position,old=t.lower.attributes.position,normal=root.geometry.attributes.normal;
   let seam=true,uv=true,normalFinite=true,visible=0,maxRimGap=-Infinity,maxStretch=0,minStretch=Infinity,opposedFaces=0;
   for(const [k,a] of Object.entries(root.geometry.attributes))ownedAttributeBytes+=a.array.byteLength;
   ownedAttributeBytes+=root.geometry.index.array.byteLength;
   for(let i=0;i<p.count;i++){
    if(old.getY(i)>=1)for(const k of ['position','normal'])for(let j=0;j<3;j++)seam&&=root.geometry.attributes[k].getComponent(i,j)===t.lower.attributes[k].getComponent(i,j);
    for(let j=0;j<2;j++)uv&&=root.geometry.attributes.uv.getComponent(i,j)===t.lower.attributes.uv.getComponent(i,j);
    const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(root.matrixWorld);
    if(old.getY(i)<.45&&Math.hypot(old.getX(i),old.getZ(i))>.28&&v.y-floor(v)>.025)visible++;
    normalFinite&&=Number.isFinite(normal.getX(i)+normal.getY(i)+normal.getZ(i));
    if(t.rim.some(r=>Math.abs(r.x-old.getX(i))+Math.abs(r.y-old.getY(i))+Math.abs(r.z-old.getZ(i))<1e-6))maxRimGap=Math.max(maxRimGap,v.y-floor(v));
   }
   const idx=root.geometry.index,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3();
   for(let i=0;i<idx.count;i+=3){
    const ids=[0,1,2].map(k=>idx.getX(i+k));a.fromBufferAttribute(old,ids[0]);b.fromBufferAttribute(old,ids[1]);c.fromBufferAttribute(old,ids[2]);
    x.fromBufferAttribute(p,ids[0]);y.fromBufferAttribute(p,ids[1]);z.fromBufferAttribute(p,ids[2]);
    for(const [u,v,q,r] of [[a,b,x,y],[b,c,y,z],[c,a,z,x]]){const oldLength=u.distanceTo(v);if(oldLength>1e-6){const ratio=q.distanceTo(r)/oldLength;maxStretch=Math.max(maxStretch,ratio);minStretch=Math.min(minStretch,ratio);}}
    const n=b.sub(a).cross(c.sub(a)),m=y.sub(x).cross(z.sub(x));if(n.lengthSq()>1e-16&&m.lengthSq()>1e-16&&n.dot(m)<0)opposedFaces++;
   }
   stats.push({kind,seam,uv,normalFinite,visible,maxRimGap,maxStretch,minStretch,opposedFaces});
  }
  for(const t of Object.values(templates)){t.upper.dispose();t.lower.dispose();}
  const intact=terrain.geometry===original.geometry&&g.__world.collision===original.collision&&g.__world.collision.triCount===original.triangles&&rocks()===rockBefore;
  const restored=()=>terrain.material===original.material&&same(forest.instanceMatrix.array,original.forest);
  h.trial.show(false);const hideExact=restored();h.trial.dispose();h.trial.dispose();
  return {before,after,loadMs,matricesExact,floorExact,upperExact,stats,ownedAttributeBytes,intact,hideExact,disposeExact:restored()};
 });
 const d=report.data;assert(d.matricesExact&&d.upperExact);assert.deepEqual(d.before.woodland74,d.after.woodland74);assert.deepEqual(d.before.placements,d.after.placements);report.checks.push('all208tree transforms and original upper attributes/indices exact79; no rigid contact translation');
 assert(d.floorExact);assert.deepEqual(d.before.woodland79,d.after.woodland79);assert.equal(d.before.triangles,d.after.triangles);report.checks.push('floor/192ferns plus48inherited unchanged, same resident triangle count, no80clasts');
 assert.equal(d.stats.length,208);assert(d.stats.every(s=>s.seam&&s.uv&&s.normalFinite&&s.visible>0&&s.maxRimGap<-.0248));report.checks.push('all208actual acquired root rims fit terrain while visible flare survives; exact UV/upper seam and finite recomputed normals');
 assert(d.intact&&d.hideExact&&d.disposeExact);report.checks.push('original rock/collision/terrain identities and OFF/idempotent restoration exact');
 assert(d.loadMs<5000);report.checks.push('unchanged five-second load gate');report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{writeFileSync(resolve(out,'placement.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(guard);}}
