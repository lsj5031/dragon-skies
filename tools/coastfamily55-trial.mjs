import assert from 'node:assert/strict';
import { launch, open } from './atrium36-browser.mjs';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
process.env.ORIGIN='http://127.0.0.1:5311';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const report={viewport:[1600,900],renderer:'Headless Chrome / SwiftShader, NOT GPU/FPS evidence',
  captures:[],checks:[],errors:[],sources:{}};
for(const path of ['src/main.js','src/assettrial/coastfamily55.js','src/assettrial/warmcoast53.js',
  'src/world/landform-trial.js','src/world/coastal-boulders.js','src/world/collision.js',
  'src/dragon/flight.js','src/dragon/anatomy.js','tools/coastfamily55-trial.mjs'])
  report.sources[path]=hash(readFileSync(new URL('../'+path,import.meta.url)));
let last=Date.now();const start=last;
const save=stage=>{last=Date.now();writeFileSync(resolve(out,'evidence.json'),JSON.stringify(report,null,2));console.log(stage);};
const browser=await launch();
const watch=setInterval(()=>{if(Date.now()-last>480000||Date.now()-start>1200000)void browser.close();},1000);
try {
  // The existing release loader has a strict 5 s cold-load fallback. Record
  // real default-page preflights, not a timeout override or substituted source.
  report.preflights=[];
  for(let i=0;i<2;i++){
    const preflight=await open(browser,'/?q=high');
    report.preflights.push(await preflight.evaluate(()=>({...__world.map.coast.state})));
    await preflight.close();save('default-preflight-'+i);
  }
  const page=await open(browser,'/?q=high&sceneAsset=coastfamily55');
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.waitForFunction('!!window.__coastFamily55',{polling:100,timeout:90000});
  report.loaded=await page.evaluate(()=>__coastFamily55.ready);
  report.releaseCoast=await page.evaluate(()=>({...__world.map.coast.state}));
  assert.equal(report.loaded.status,'loaded',report.loaded.error);
  assert(report.loaded.placements.every(p=>p.rimVertices>0&&p.maximumRimGap<=0
    &&p.liftedHalfMeterNegative>0));
  report.checks.push('complete welded native rims settled below real terrain; lifted-half-meter negative');
  save('loaded');
  const world=()=>page.evaluate(async()=>{
    const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
      new Uint8Array(a.buffer,a.byteOffset,a.byteLength)))).map(b=>b.toString(16).padStart(2,'0')).join('');
    const terrain=__world.map.terrain,forest=__world.map.group.getObjectByName('forest');
    return {terrain:await sha(terrain.geometry.attributes.position.array),
      terrainIndex:await sha(terrain.geometry.index.array),
      forest:{count:forest.count,visible:forest.visible,matrix:await sha(forest.instanceMatrix.array),
        color:await sha(forest.instanceColor.array)}};
  });
  report.worldBefore=await world();
  report.nativeAndInstances=await page.evaluate(async()=>{
    const t=__coastFamily55,T=__three.THREE;
    const sourceMeshes={};
    t.warm.group.traverse(o=>{if(o.isMesh)sourceMeshes.coast=o;});
    __world.map.coast.group.children[0].traverse(o=>{if(o.isMesh)sourceMeshes.boulder=o;});
    const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
      new Uint8Array(a.buffer,a.byteOffset,a.byteLength)))).map(b=>b.toString(16).padStart(2,'0')).join('');
    const sources={};
    for(const [name,o] of Object.entries(sourceMeshes)){
      const g=o.geometry;sources[name]={vertices:g.attributes.position.count,triangles:g.index.count/3,
        position:await sha(g.attributes.position.array),normal:await sha(g.attributes.normal.array),
        uv:await sha(g.attributes.uv.array),index:await sha(g.index.array)};
    }
    const clones=[];
    t.group.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh)return;
      const source=Object.entries(sourceMeshes).find(([,s])=>s.geometry===o.geometry&&s.material===o.material)?.[0];
      clones.push({name:o.parent.name,source:source??null,complete:!!source});
    });
    const original=__world.map.group.getObjectByName('outcrops'),
      kept=t.group.getObjectByName('coastfamily55-retained-outcrops'),
      a=new T.Matrix4(),b=new T.Matrix4(),ca=new T.Color(),cb=new T.Color();
    let exact=true;
    t.state.retainedInstances.forEach((i,j)=>{
      original.getMatrixAt(i,a);kept.getMatrixAt(j,b);original.getColorAt(i,ca);kept.getColorAt(j,cb);
      exact&&=a.equals(b)&&ca.equals(cb);
    });
    t.show(false);const originalVisible=original.visible,oldIndex=Object.getOwnPropertyDescriptors(__world.collision);
    t.show(true);const retiredHidden=!original.visible&&kept.count===original.count-2;
    t.show(false);
    const exactBeforeIndex=Object.entries(oldIndex).every(([k,d])=>{
      const now=Object.getOwnPropertyDescriptor(__world.collision,k);
      return now?.value===d.value&&now?.get===d.get&&now?.set===d.set;
    });
    t.show(true);
    return {sources,clones,originalCount:original.count,keptCount:kept.count,
      retired:t.state.retiredInstances,exact,originalVisible,retiredHidden,exactBeforeIndex,
      oldOutcropCollision:t.state.oldOutcropCollision};
  });
  assert.equal(report.nativeAndInstances.clones.length,8);
  assert(report.nativeAndInstances.clones.every(c=>c.complete));
  assert.equal(report.nativeAndInstances.sources.coast.vertices,648187);
  assert.equal(report.nativeAndInstances.sources.boulder.vertices,53437);
  assert(report.nativeAndInstances.exact&&report.nativeAndInstances.retiredHidden
    &&report.nativeAndInstances.exactBeforeIndex);
  assert.deepEqual(report.nativeAndInstances.retired,[87,98]);
  report.checks.push('complete native source identity/UV/index hashes and exact per-instance selection/restoration');
  await page.evaluate(()=>{
    __pause(true);__world.input.reset({holdCourse:true});__world.actions.reset();
    __dragon.instance.flight.arrive(new __three.THREE.Vector3(-380,__ground(-380,460)+12,465),Math.PI);
    __teleport(-380,__ground(-380,460)+12,465,Math.PI);
    __view('threeBack',21,40,true);
  });
  async function pair(name,position,look) {
    if(position)await page.evaluate(([p,l])=>__cam(p,l),[position,look]);
    const states=[];
    for(const enabled of [false,true]){
      const state=await page.evaluate(enabled=>{
        __coastFamily55.show(enabled);__cam();
        const d=__dragon.instance,c=__three.camera;
        return {time:__setTime(0),root:d.group.position.toArray(),quaternion:d.group.quaternion.toArray(),
          body:Array.from(d.bodyMesh.geometry.attributes.position.array),controls:{...d.controls},
          camera:[c.position.toArray(),c.quaternion.toArray(),c.fov],
          triangles:__world.collision.triCount,enabled:__coastFamily55.state.enabled,
          isolatedScanVisible:__coastFamily55.warm.group.visible};
      },enabled);
      state.body=hash(JSON.stringify(state.body));states.push(state);
      const file=resolve(out,`${name}-${enabled?'after':'before'}.png`);
      await page.screenshot({path:file});
      report.captures.push({name:`${name}-${enabled?'after':'before'}`,file,sha256:hash(readFileSync(file)),state});
      save(`${name}-${enabled?'after':'before'}`);
    }
    const same=s=>[s.time,s.root,s.quaternion,s.body,s.controls,s.camera];
    assert.deepEqual(same(states[0]),same(states[1]));
    assert.equal(states[0].isolatedScanVisible,true);
    assert.equal(states[1].isolatedScanVisible,false);
    assert.equal(states[1].triangles-states[0].triangles,report.loaded.expectedAddedTriangles);
    report.checks.push('exact same-state '+name);
  }
  await pair('whole',[-358,28,474],[-387,16,458]);
  await pair('coast',[-350,47,503],[-400,8,448]);
  await pair('ground',[-387,15,491],[-401,8,454]);
  report.registration=await page.evaluate(()=>{
    const t=__coastFamily55,T=__three.THREE,p=new T.Vector3(),result=[];
    t.group.updateWorldMatrix(true,true);
    t.group.traverse(o=>{
      if(!o.isMesh||o.isInstancedMesh)return;
      const a=o.geometry.attributes.position;let missing=0,negative=0,max=0;
      for(let i=0;i<a.count;i+=8191){
        p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
        t.show(true);const d=__world.collision.nearest(p,.01);if(d<0)missing++;else max=Math.max(max,d);
        t.show(false);if(__world.collision.nearest(p,.01)<0)negative++;
      }
      result.push({name:o.parent.name,triangles:o.geometry.index.count/3,
        matrix:o.matrixWorld.toArray(),missing,negative,max});
    });
    t.show(true);return result;
  });
  assert.equal(report.registration.length,8);
  assert(report.registration.every(r=>r.missing===0&&(r.triangles===97964||r.triangles===1260423)));
  assert(report.registration.some(r=>r.negative>0));
  report.checks.push('all exact native source surfaces registered; missing-registration negative');
  report.scanReplacement=await page.evaluate(()=>{
    const t=__coastFamily55,T=__three.THREE,p=new T.Vector3();
    let samples=0,baselineMissing=0,replacementMissing=0;
    t.warm.group.updateWorldMatrix(true,true);
    t.warm.group.traverse(o=>{
      if(!o.isMesh)return;
      const a=o.geometry.attributes.position;
      for(let i=0;i<a.count;i+=8191){
        p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);samples++;
        t.show(false);if(__world.collision.nearest(p,.01)<0)baselineMissing++;
        t.show(true);if(__world.collision.nearest(p,.01)<0)replacementMissing++;
      }
    });
    t.show(true);return {samples,baselineMissing,replacementMissing};
  });
  assert.equal(report.scanReplacement.baselineMissing,0);
  assert(report.scanReplacement.replacementMissing>0);
  report.checks.push('isolated scan removed from both rendering and collision');
  report.worldAfter=await world();assert.deepEqual(report.worldBefore,report.worldAfter);
  report.checks.push('terrain geometry/index and entire forest unchanged');
  // Retain the real landing negative. Do not lower the hero or raise a floor.
  await page.evaluate(()=>{
    __dragon.instance.flight.arrive(new __three.THREE.Vector3(-380,__ground(-380,460)+12,485),Math.PI);
    __teleport(-380,__ground(-380,460)+12,485,Math.PI);__action('land');
  });
  report.approach=[];
  for(let i=0;i<48;i++){
    const s=await page.evaluate(()=>{__setTime(__setTime(0)+.25);__pause(true);
      return {position:__dragon.state.position.toArray(),perched:__dragon.instance.flight.perched};});
    report.approach.push(s);save('landing-step-'+i);if(s.perched&&i>8)break;
  }
  for(let i=0;i<8;i++)await page.evaluate(()=>__setTime(__setTime(0)+.25));
  await page.evaluate(()=>__view('side2',14,40,true));
  await pair('landing-negative');
  report.feet=await page.evaluate(()=>{
    const T=__three.THREE,feet=[null,null,null,null],d=__dragon.instance;
    d.group.updateMatrixWorld(true);
    d.group.traverseVisible(o=>{
      const m=/^(?:toe|footclaw)(\d)/.exec(o.name);if(!m||!o.isMesh)return;
      const a=o.geometry.attributes.position;
      for(let i=0;i<a.count;i++){
        const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld),j=+m[1];
        if(!feet[j]||p.y<feet[j][1])feet[j]=p.toArray();
      }
    });
    return feet.map(point=>{
      if(!point)return null;
      const p=new T.Vector3().fromArray(point),ray=new T.Raycaster(p.clone().add(new T.Vector3(0,2,0)),
        new T.Vector3(0,-1,0),0,12),t=__coastFamily55;
      const reference=ray.intersectObject(t.warm.group,true)[0];
      const hit=ray.intersectObjects([__world.map.terrain,t.group],true)[0];
      return {point,actualHeight:hit?.point.y??null,gap:hit?p.y-hit.point.y:null,
        oldScanReferenceGap:reference?p.y-reference.point.y:null};
    });
  });
  report.contact={maximumMeters:.03,passed:report.feet.every(f=>f?.gap!==null&&f?.gap>=0&&f?.gap<.03),
    status:'OPEN, no stance/collision/hero edits'};
  report.lifecycle=await page.evaluate(()=>{
    const t=__coastFamily55,borrowed=__world.map.coast.group.children[0].children[0].geometry;
    let disposals=0;const listener=()=>disposals++;borrowed.addEventListener('dispose',listener);
    t.show(false);const collision=__world.collision.triCount,material=__world.map.terrain.material;
    const owned=[];t.show(true);
    const m=__world.map.terrain.material;m.addEventListener('dispose',()=>owned.push('material'));
    const active=__world.collision.triCount;t.show(false);
    const restored=__world.collision.triCount===collision&&__world.map.terrain.material===material;
    t.dispose();t.dispose();borrowed.removeEventListener('dispose',listener);
    return {restored,active,collision,borrowedDisposals:disposals,owned,state:t.state,
      noPanel:!document.querySelector('[data-warmcoast53]')};
  });
  assert(report.lifecycle.restored);assert.equal(report.lifecycle.borrowedDisposals,0);
  assert.deepEqual(report.lifecycle.owned,[]);assert.equal(report.lifecycle.state.disposals,1);
  assert(report.lifecycle.noPanel);assert.deepEqual(report.errors,[]);
  report.status='PASS';save('complete');
}catch(error){report.status='FAIL';report.error=error.stack;save('failed');throw error;}
finally{clearInterval(watch);await browser.close();}
