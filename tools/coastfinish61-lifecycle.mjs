import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch,open} from './coastfinish61-browser.mjs';
process.env.ORIGIN='http://127.0.0.1:5325';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={modes:{},errors:[],renderer:'Headless Chrome / SwiftShader'};
let browser;let last=Date.now();const start=last;
const save=stage=>{last=Date.now();writeFileSync(resolve(out,'lifecycle.json'),JSON.stringify(report,null,2));console.log(stage);};
const watch=setInterval(()=>{if(Date.now()-last>480000||Date.now()-start>1200000)void browser?.close();},1000);
try{
  for(const mode of ['abort','decode','timeout','cancel','late','dispose','removed','coast-removed','context']){
    browser=await launch();
    const page=await open(browser,'/?q=high');
    page.on('pageerror',e=>report.errors.push(e.message));
    let held;
    page.removeAllListeners('request');
    page.on('request',r=>{
      if(r.url().endsWith('/shoreground58/coast_land_rocks_03/coast_land_rocks_03_1k.gltf')){
        if(mode==='abort')return void r.abort();
        if(mode==='decode')return void r.respond({status:200,contentType:'model/gltf+json',body:'invalid glTF'});
        if(mode==='timeout'){held=r;return;}
      }
      void r.continue();
    });
    report.modes[mode]=await page.evaluate(async mode=>{
      const {createShoreGround58}=await import('/src/assettrial/shoreground58.js');
      const loaderURL=performance.getEntriesByType('resource').find(r=>r.name.includes('GLTFLoader')).name;
      const {GLTFLoader}=await import(loaderURL);
      const {renderer,scene,camera}=__three,{map,collision,ocean,marks,rocks}=__world;
      const index=Object.getOwnPropertyDescriptors(collision),render=renderer.render,
        tone=renderer.toneMapping,shadow=renderer.shadowMap.enabled,terrainMaterial=map.terrain.material;
      const borrowed=new Set([terrainMaterial,map.terrain.geometry]),counts=[],bitmaps=[];
      const collect=(root,set)=>root.traverse(o=>{
        if(o.geometry)set.add(o.geometry);
        for(const m of [o.material].flat().filter(Boolean)){
          set.add(m);for(const value of Object.values(m))if(value?.isTexture)set.add(value);
        }
      });
      collect(map.coast.group,borrowed);
      const outcrops=map.group.getObjectByName('outcrops');
      borrowed.add(outcrops.geometry);borrowed.add(outcrops.material);
      const track=(set,owner)=>{for(const resource of set){
        const row={owner,type:resource.type??'Texture',count:0};counts.push(row);
        resource.addEventListener('dispose',()=>row.count++);
        if((owner==='scan-owned'||owner==='late-owned')&&resource.isTexture&&resource.image?.close){
          const bitmap=resource.image,close=bitmap.close.bind(bitmap),record={closed:0};bitmaps.push(record);
          bitmap.close=()=>{record.closed++;close();};
        }
      }};
      track(borrowed,'borrowed');
      let t,late=false,lateOwned=new Set();
      const parse=GLTFLoader.prototype.parseAsync;
      if(mode==='late')GLTFLoader.prototype.parseAsync=async function(...args){
        const data=await parse.apply(this,args);
        if(data.scene.getObjectByName('coast_land_rocks_03')){
          collect(data.scene,lateOwned);track(lateOwned,'late-owned');late=true;t.dispose();
        }
        return data;
      };
      const started=performance.now();
      t=createShoreGround58({renderer,scene,map,collision,ocean,marks,rocks,dragon:__dragon});
      if(mode==='cancel')t.dispose();
      await t.ready;
      // Drain any non-abortable real glTF decode that completed after cancel.
      if(mode==='late')GLTFLoader.prototype.parseAsync=parse;
      await t.coast.ready;
      const prerequisites={release:{...map.coast.state},coast:{...t.coast.state},warm:{...t.coast.warm.state},landform:{...t.coast.warm.group.userData.state}};
      const loaded=t.state.status,error=t.state.error,elapsed=performance.now()-started;
      let instance=0;
      if(loaded==='loaded'){
        __teleport(-380,24,465,Math.PI);__view('threeBack',21,40,true);
        renderer.render(scene,camera);
        const own=new Set(),warm=new Set();
        collect(t.group,own);collect(t.coast.warm.group,warm);
        track(own,'scan-owned');track(warm,'warm-owned');
        const refined=new Set(t.refinement.materials.values());
        const sand=map.terrain.material;
        refined.add(sand);
        for(const u of Object.values(sand.userData.sand56))refined.add(u.value);
        refined.add(t.refinement.transition.material);
        track(refined,'refinement-owned');
        t.coast.group.getObjectByName('coastfamily55-retained-outcrops')
          .addEventListener('dispose',()=>instance++);
        if(mode==='removed')t.group.removeFromParent();
        if(mode==='coast-removed')t.coast.group.removeFromParent();
        if(mode==='context'){
          const canvas=renderer.domElement,ext=renderer.getContext().getExtension('WEBGL_lose_context');
          const event=name=>new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>reject(Error(name)),10000);
            canvas.addEventListener(name,()=>{clearTimeout(timer);resolve();},{once:true});
          });
          const lost=event('webglcontextlost');ext.loseContext();await lost;
          const restored=event('webglcontextrestored');setTimeout(()=>ext.restoreContext(),100);await restored;
        }
      }
      t.dispose();t.dispose();renderer.render(scene,camera);
      return {loaded,error,elapsed,prerequisites,state:t.state,coast:t.coast.state.status,counts,bitmaps,instance,late,
        restored:map.terrain.material===terrainMaterial,renderRestored:renderer.render===render,
        toneRestored:renderer.toneMapping===tone,shadowRestored:renderer.shadowMap.enabled===shadow,
        exactIndex:Object.entries(index).every(([k,d])=>{
          const n=Object.getOwnPropertyDescriptor(collision,k);
          return n.value===d.value&&n.get===d.get&&n.set===d.set;
        }),glError:renderer.getContext().getError()};
    },mode);
    if(held)await held.continue().catch(()=>{});
    const info=report.modes[mode];save(mode);
    assert.equal(info.loaded,['abort','decode','timeout'].includes(mode)?'fallback':
      ['cancel','late'].includes(mode)?'disposed':'loaded',JSON.stringify(info));
    assert(info.restored&&info.renderRestored&&info.toneRestored&&info.shadowRestored&&info.exactIndex);
    assert.equal(info.state.disposals,1);assert.equal(info.coast,'disposed');
    assert(info.counts.every(r=>r.count===(r.owner==='borrowed'?0:1)));
    if(info.loaded==='loaded'){
      assert.equal(info.prerequisites.release.status,'loaded');
      assert.equal(info.counts.filter(r=>r.owner==='borrowed').length,9);
      assert.equal(info.counts.filter(r=>r.owner==='scan-owned').length,5);
      assert.equal(info.counts.filter(r=>r.owner==='warm-owned').length,5);
      assert.equal(info.counts.filter(r=>r.owner==='refinement-owned').length,6);
      assert.equal(info.instance,1);
    }
    if(info.loaded==='loaded'||mode==='late'){
      assert.equal(info.bitmaps.length,3);assert(info.bitmaps.every(b=>b.closed===1));
    }
    if(mode==='late'){assert(info.late);assert.equal(info.counts.filter(r=>r.owner==='late-owned').length,5);}
    if(mode==='timeout'){assert(info.elapsed>=14500);assert.match(info.error,/15000ms/);}
    assert.equal(info.glError,0);await page.close();await browser.close();browser=undefined;
  }
  assert.deepEqual(report.errors,[]);report.status='PASS';save('complete');
}catch(e){report.status='FAIL';report.error=e.stack;save('failed');throw e;}
finally{clearInterval(watch);await browser?.close();}
