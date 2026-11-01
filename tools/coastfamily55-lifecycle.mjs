import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch, open } from './atrium36-browser.mjs';
process.env.ORIGIN='http://127.0.0.1:5311';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={modes:{},errors:[],renderer:'headless Chrome / SwiftShader'};
const browser=await launch();let last=Date.now();const start=last;
const save=stage=>{last=Date.now();writeFileSync(resolve(out,'coastfamily55-lifecycle.json'),JSON.stringify(report,null,2));console.log(stage);};
const watch=setInterval(()=>{if(Date.now()-last>480000||Date.now()-start>1200000)void browser.close();},1000);
try{
  for(const mode of ['abort','cancel','removed','context']){
    const page=await open(browser,'/?q=high');
    page.on('pageerror',e=>report.errors.push(e.message));
    assert(await page.evaluate(()=>!window.__coastBlend54&&!performance.getEntriesByType('resource')
      .some(r=>new URL(r.name).pathname.includes('/coast_rocks_02/'))));
    // Prepend the exact asset-failure decision, before the common pass-through.
    if(mode==='abort'){
      page.removeAllListeners('request');
      page.on('request',r=>{
        if(new URL(r.url()).pathname.endsWith('/coast_rocks_02.bin'))return void r.abort();
        void r.continue();
      });
    }
    const info=report.modes[mode]=await page.evaluate(async mode=>{
      const {createCoastFamily55}=await import('/src/assettrial/coastfamily55.js');
      const {renderer,scene}=__three, {map,collision,ocean,marks,rocks}=__world;
      const before={count:collision.triCount,render:renderer.render,tone:renderer.toneMapping,
        shadow:renderer.shadowMap.enabled,material:map.terrain.material,
        descriptors:Object.getOwnPropertyDescriptors(collision),
        outcrops:map.group.getObjectByName('outcrops').visible,
        water:ocean.mesh.material.uniforms.uMid.value.clone()};
      const t=createCoastFamily55({scene,renderer,dragon:__dragon,map,collision,ocean,marks,rocks});
      if(mode==='cancel')t.dispose();
      await t.ready;
      const loaded=t.state.status,resources=new Set(),warmResources=new Set(),counts=[],ownedCounts=[];
      let shadowDisposals=0;
      if(mode==='context'||mode==='removed'){
        if(loaded!=='loaded')throw Error('Actual source load required: '+JSON.stringify(t.state));
        __teleport(-380,24,465,Math.PI);__view('threeBack',21,40,true);
        renderer.render(scene,__three.camera);
        t.group.traverse(o=>{
          if(o.geometry)resources.add(o.geometry);
          for(const m of [o.material].flat().filter(Boolean)){
            resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
          }
        });
        t.warm.group.traverse(o=>{
          if(o.geometry)warmResources.add(o.geometry);
          for(const m of [o.material].flat().filter(Boolean)){
            warmResources.add(m);for(const v of Object.values(m))if(v?.isTexture)warmResources.add(v);
          }
        });
        for(const r of resources){const row={type:r.type??'BufferGeometry',
          owner:warmResources.has(r)?'warm-owned':'release-borrowed',count:0};
          counts.push(row);r.addEventListener('dispose',()=>row.count++);}
        const row={type:'InstancedMesh',count:0};ownedCounts.push(row);
        t.group.getObjectByName('coastfamily55-retained-outcrops')
          .addEventListener('dispose',()=>row.count++);
        scene.children.find(o=>o.name==='atriumlight37-sun').shadow.map
          .addEventListener('dispose',()=>shadowDisposals++);
        const canvas=renderer.domElement,ext=renderer.getContext().getExtension('WEBGL_lose_context');
        const event=name=>new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(Error(name)),10000);
          canvas.addEventListener(name,()=>{clearTimeout(timer);resolve();},{once:true});
        });
        if(mode==='context'){
          const lost=event('webglcontextlost');ext.loseContext();await lost;
          const restored=event('webglcontextrestored');setTimeout(()=>ext.restoreContext(),100);await restored;
        }else t.group.removeFromParent();
        renderer.render(scene,__three.camera);
      }
      t.dispose();t.dispose();
      return {loaded,status:t.state.status,disposals:t.state.disposals,counts,ownedCounts,shadowDisposals,
        restored:{collision:collision.triCount===before.count,render:renderer.render===before.render,
          exactIndex:Object.entries(before.descriptors).every(([k,d])=>{
            const now=Object.getOwnPropertyDescriptor(collision,k);
            return now?.value===d.value&&now?.get===d.get&&now?.set===d.set;
          }),
          outcrops:map.group.getObjectByName('outcrops').visible===before.outcrops,
          tone:renderer.toneMapping===before.tone,shadow:renderer.shadowMap.enabled===before.shadow,
          material:map.terrain.material===before.material,
          water:ocean.mesh.material.uniforms.uMid.value.equals(before.water)},
        glError:renderer.getContext().getError()};
    },mode);
    assert.equal(info.loaded,mode==='abort'?'fallback':mode==='cancel'?'disposed':'loaded');
    assert.equal(info.disposals,1);assert(Object.values(info.restored).every(Boolean));assert.equal(info.glError,0);
    if(mode==='context'||mode==='removed'){
      assert.equal(info.counts.filter(r=>r.owner==='warm-owned').length,5);
      assert.equal(info.counts.filter(r=>r.owner==='release-borrowed').length,7);
      assert(info.counts.every(r=>r.count===(r.owner==='warm-owned'?1:0)));
      assert.equal(info.ownedCounts.length,1);assert(info.ownedCounts.every(r=>r.count===1));
      assert.equal(info.shadowDisposals,1);
    }
    await page.close();save(mode);
  }
  assert.deepEqual(report.errors,[]);report.status='PASS';save('complete');
}catch(e){report.status='FAIL';report.error=e.stack;save('failed');throw e;}
finally{clearInterval(watch);await browser.close();}
