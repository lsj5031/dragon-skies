import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch,open} from './atrium36-browser.mjs';
process.env.ORIGIN='http://127.0.0.1:5315';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={modes:{},errors:[],renderer:'Headless Chrome / SwiftShader'};
const browser=await launch();let last=Date.now();const start=last;
const save=stage=>{last=Date.now();writeFileSync(resolve(out,'lifecycle.json'),JSON.stringify(report,null,2));console.log(stage);};
const watch=setInterval(()=>{if(Date.now()-last>480000||Date.now()-start>1200000)void browser.close();},1000);
try{
  for(const mode of ['abort','decode','timeout','cancel','dispose','removed','context']){
    const page=await open(browser,'/?q=high');
    page.on('pageerror',e=>report.errors.push(e.message));
    let held;
    page.removeAllListeners('request');
    page.on('request',r=>{
      if(r.url().includes('/sandcandidate57/')&&r.url().endsWith('_arm_1k.jpg')){
        if(mode==='abort')return void r.abort();
        if(mode==='decode')return void r.respond({status:200,contentType:'image/jpeg',body:'invalid JPEG'});
        if(mode==='timeout'){held=r;return;}
      }
      void r.continue();
    });
    const info=report.modes[mode]=await page.evaluate(async mode=>{
      const {createSandMaterial56}=await import('/src/assettrial/shorematerial56.js');
      const {map,collision}=__world,{renderer,scene,camera}=__three,terrain=map.terrain;
      const original=terrain.material,geometry=terrain.geometry,
        index=Object.getOwnPropertyDescriptors(collision),counts=[];
      for(const resource of [original,geometry,...Object.values(original).filter(v=>v?.isTexture)]){
        const row={type:resource.type,count:0};counts.push(row);
        resource.addEventListener('dispose',()=>row.count++);
      }
      const {sandCandidate57}=await import('/src/assettrial/sandcandidate57.js');
      const t=createSandMaterial56(terrain,renderer,sandCandidate57);
      if(mode==='cancel')t.dispose();
      await t.ready;const loaded=t.state.status,owned=[];
      if(loaded==='loaded'){
        const material=terrain.material,resources=[material,
          ...Object.values(material.userData.sand56).map(u=>u.value)];
        for(const resource of resources){
          const row={type:resource.type??'Texture',count:0};owned.push(row);
          resource.addEventListener('dispose',()=>row.count++);
        }
        renderer.render(scene,camera);
        if(mode==='removed')terrain.removeFromParent();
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
      return {loaded,state:t.state,counts,owned,restored:terrain.material===original,
        exactIndex:Object.entries(index).every(([k,d])=>{
          const n=Object.getOwnPropertyDescriptor(collision,k);
          return n.value===d.value&&n.get===d.get&&n.set===d.set;
        }),sameGeometry:terrain.geometry===geometry,glError:renderer.getContext().getError()};
    },mode);
    if(held)await held.continue().catch(()=>{});
    assert.equal(info.loaded,['abort','decode','timeout'].includes(mode)?'fallback':mode==='cancel'?'disposed':'loaded');
    assert(info.restored&&info.exactIndex&&info.sameGeometry);
    assert.equal(info.state.disposals,1);assert(info.counts.every(r=>r.count===0));
    if(['dispose','removed','context'].includes(mode)){
      assert.equal(info.owned.length,4);assert(info.owned.every(r=>r.count===1));
    }
    assert.equal(info.glError,0);await page.close();save(mode);
  }
  // The composed trial owns its coast facility but never release resources.
  report.composed={};
  for(const mode of ['removed','context']){
    const page=await open(browser,'/?q=high');
    page.on('pageerror',e=>report.errors.push(e.message));
    const info=report.composed[mode]=await page.evaluate(async mode=>{
      const {createSandCandidate57:createShoreMaterial56}=await import('/src/assettrial/sandcandidate57.js');
      const {renderer,scene,camera}=__three,{map,collision,ocean,marks,rocks}=__world;
      const terrain=map.terrain,original=terrain.material,
        index=Object.getOwnPropertyDescriptors(collision),render=renderer.render,
        tone=renderer.toneMapping,shadow=renderer.shadowMap.enabled;
      const t=createShoreMaterial56({renderer,scene,map,collision,ocean,marks,rocks,dragon:__dragon});
      await t.ready;
      if(t.sand?.state.status!=='loaded')throw Error('Composed actual source load required');
      __teleport(-380,24,465,Math.PI);__view('threeBack',21,40,true);
      renderer.render(scene,camera);
      const resources=new Set([original,terrain.geometry]),warm=new Set(),counts=[];
      const collect=(group,set)=>group.traverse(o=>{
        if(o.geometry)set.add(o.geometry);
        for(const m of [o.material].flat().filter(Boolean)){
          set.add(m);for(const v of Object.values(m))if(v?.isTexture)set.add(v);
        }
      });
      collect(t.coast.group,resources);collect(t.coast.warm.group,warm);
      const sand=new Set([terrain.material,...Object.values(terrain.material.userData.sand56).map(u=>u.value)]);
      for(const r of sand)resources.add(r);
      for(const resource of resources){
        const row={owner:sand.has(resource)?'sand-owned':warm.has(resource)?'warm-owned':'release-borrowed',count:0};
        counts.push(row);resource.addEventListener('dispose',()=>row.count++);
      }
      let instance=0,shadowDisposals=0;
      t.coast.group.getObjectByName('coastfamily55-retained-outcrops')
        .addEventListener('dispose',()=>instance++);
      scene.children.find(o=>o.name==='atriumlight37-sun').shadow.map
        .addEventListener('dispose',()=>shadowDisposals++);
      if(mode==='removed')t.coast.group.removeFromParent();
      else{
        const canvas=renderer.domElement,ext=renderer.getContext().getExtension('WEBGL_lose_context');
        const event=name=>new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(Error(name)),10000);
          canvas.addEventListener(name,()=>{clearTimeout(timer);resolve();},{once:true});
        });
        const lost=event('webglcontextlost');ext.loseContext();await lost;
        const restored=event('webglcontextrestored');setTimeout(()=>ext.restoreContext(),100);await restored;
      }
      t.dispose();t.dispose();renderer.render(scene,camera);
      return {sand:t.sand.state,coast:t.coast.state.status,warm:t.coast.warm.state.status,
        restored:terrain.material===original,counts,instance,shadowDisposals,
        exactIndex:Object.entries(index).every(([k,d])=>{
          const n=Object.getOwnPropertyDescriptor(collision,k);
          return n.value===d.value&&n.get===d.get&&n.set===d.set;
        }),renderRestored:renderer.render===render,toneRestored:renderer.toneMapping===tone,
        shadowRestored:renderer.shadowMap.enabled===shadow,glError:renderer.getContext().getError()};
    },mode);
    assert(info.restored&&info.exactIndex&&info.renderRestored&&info.toneRestored&&info.shadowRestored);
    assert.equal(info.counts.filter(r=>r.owner==='sand-owned').length,4);
    assert.equal(info.counts.filter(r=>r.owner==='warm-owned').length,5);
    assert.equal(info.counts.filter(r=>r.owner==='release-borrowed').length,9);
    assert(info.counts.every(r=>r.count===(r.owner==='release-borrowed'?0:1)));
    assert.equal(info.instance,1);assert.equal(info.shadowDisposals,1);assert.equal(info.glError,0);
    assert.equal(info.sand.disposals,1);assert.equal(info.coast,'disposed');assert.equal(info.warm,'disposed');
    await page.close();save('composed-'+mode);
  }
  assert.deepEqual(report.errors,[]);report.status='PASS';save('complete');
}catch(e){report.status='FAIL';report.error=e.stack;save('failed');throw e;}
finally{clearInterval(watch);await browser.close();}
