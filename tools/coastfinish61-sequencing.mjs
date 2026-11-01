import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch,open} from './coastfinish61-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={prewarm:false,errors:[]};let held;
const browser=await launch();
try{
  const page=await open(browser,'/?q=high');
  page.on('pageerror',e=>report.errors.push(e.message));
  page.removeAllListeners('request');
  page.on('request',r=>{
    if(r.url().endsWith('/coast_land_rocks_03_1k.gltf')){held=r;return;}
    void r.continue();
  });
  report.result=await page.evaluate(async()=>{
    const {createShoreGround58}=await import('/src/assettrial/shoreground58.js');
    const {map,collision,ocean,marks,rocks}=__world,{scene,renderer}=__three;
    const terrain=map.terrain.material,water=ocean.mesh.material;
    const t=createShoreGround58({map,collision,ocean,marks,rocks,scene,renderer,dragon:__dragon});
    // The scan response stays held. Native material readiness must not expose
    // either material before the missing exact-geometry prerequisite.
    await t.coast.ready;
    while(!t.refinement&&t.state.status==='loading')await new Promise(r=>setTimeout(r,10));
    if(!t.refinement)throw Error('Material preparation not reached');
    await t.refinement.ready;
    const before={status:t.state.status,material:t.refinement.sand.state.status,
      terrainHidden:map.terrain.material===terrain,waterHidden:ocean.mesh.material===water,
      scanHidden:!t.group.visible,transitionEnabled:t.refinement.transition.state.enabled};
    const own=new Set([...t.refinement.materials.values(),t.refinement.sand.material,
      t.refinement.transition.material,
      ...Object.values(t.refinement.sand.material.userData.sand56).map(u=>u.value)]);
    const counts=[];for(const resource of own){
      const row={type:resource.type,count:0};counts.push(row);
      resource.addEventListener('dispose',()=>row.count++);
    }
    t.dispose();t.dispose();await t.ready;
    return {before,status:t.state.status,disposals:t.state.disposals,counts,
      terrainRestored:map.terrain.material===terrain,waterRestored:ocean.mesh.material===water};
  });
  const r=report.result;assert.equal(r.before.status,'loading');assert.equal(r.before.material,'loaded');
  assert(r.before.terrainHidden&&r.before.waterHidden&&r.before.scanHidden&&!r.before.transitionEnabled);
  assert.equal(r.status,'disposed');assert.equal(r.disposals,1);
  assert(r.terrainRestored&&r.waterRestored);assert.equal(r.counts.length,6);
  assert(r.counts.every(c=>c.count===1));assert.deepEqual(report.errors,[]);
  report.status='PASS';
}catch(e){report.status='FAIL';report.error=e.stack;process.exitCode=1;}
finally{
  await held?.abort().catch(()=>{});await browser.close();
  writeFileSync(resolve(out,'sequencing.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
}
