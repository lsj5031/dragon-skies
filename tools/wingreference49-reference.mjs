import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { launch, open } from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
process.env.ORIGIN='http://127.0.0.1:5299';
const browser=await launch(),watch=setTimeout(()=>browser.process()?.kill('SIGTERM'),480000);
const report={captures:[],status:'RUNNING',note:'Actual acquired CC0 textured skin, static author pose. Structural reference only, not CG accepted.'};
try{
 const page=await open(browser,'/src/assettrial/combinedflow46.html?q=high&contact=posed&advance=contact&exact=limb&fold=compact');
 await page.waitForFunction('window.__combinedflow46Ready && __world.map.group.userData.atrium36State.status==="loaded"',{polling:100,timeout:90000});
 await page.keyboard.press('e');
 await page.evaluate(()=>{const r=__three.renderer,draw=r.render;r.render=()=>{};try{__setTime(__setTime(0)+(1440-.5)/120);}finally{r.render=draw;}});
 for(const view of ['side','back']){
  const camera=await page.evaluate(view=>{__view(view,11,38);const c=__three.camera;return {p:c.position.toArray(),q:c.quaternion.toArray(),fov:c.fov,time:__setTime(0)};},view);
  const name='current-'+view,path=resolve(out,name+'.png');await page.screenshot({path});
  report.captures.push({name,camera,sha256:createHash('sha256').update(readFileSync(path)).digest('hex')});
 }
 report.asset=await page.evaluate(async()=>{
  const {createDragonAssetTrial}=await import('/src/assettrial/dragon32.js');
  const a=window.__reference49=createDragonAssetTrial({scene:__three.scene,original:__dragon.instance.group,renderer:__three.renderer});
  await a.ready;if(a.state.status!=='loaded')throw Error(JSON.stringify(a.state));a.select('static');a.update(__setTime(0));
  const bones=[],meshes=[];
  a.group.traverse(o=>{
   if(o.isBone)bones.push({name:o.name,parent:o.parent?.name,p:o.getWorldPosition(new __three.THREE.Vector3()).toArray()});
   if(o.isSkinnedMesh){
    const p=o.geometry.attributes.position,si=o.geometry.attributes.skinIndex,sw=o.geometry.attributes.skinWeight;
    const wingBones=o.skeleton.bones.map((b,i)=>/wing/.test(b.name)?i:-1).filter(i=>i>=0);
    const box=new __three.THREE.Box3(),v=new __three.THREE.Vector3();let count=0;
    for(let i=0;i<p.count;i++)if([0,1,2,3].some(k=>wingBones.includes(si.array[i*4+k])&&sw.array[i*4+k]>0)){
      o.getVertexPosition(i,v);box.expandByPoint(v.applyMatrix4(o.matrixWorld));count++;
    }
    meshes.push({name:o.name,triangles:(o.geometry.index?.count??p.count)/3,wingVertices:count,wingBounds:[box.min.toArray(),box.max.toArray()],wingBones:wingBones.map(i=>o.skeleton.bones[i].name)});
   }
  });return {state:a.state,bones,meshes};
 });
 for(const view of ['side','back']){
  const camera=await page.evaluate(view=>{__view(view,11,38);const c=__three.camera;return {p:c.position.toArray(),q:c.quaternion.toArray(),fov:c.fov,time:__setTime(0)};},view);
  assert.deepEqual(camera,report.captures.find(c=>c.name==='current-'+view).camera);
  const name='authored-'+view,path=resolve(out,name+'.png');await page.screenshot({path});
  report.captures.push({name,camera,sha256:createHash('sha256').update(readFileSync(path)).digest('hex')});
 }
 report.status='PASS';
}catch(e){report.status='FAIL';report.error=e.stack;throw e;}
finally{writeFileSync(resolve(out,'reference.json'),JSON.stringify(report,null,2));clearTimeout(watch);await browser.close();}
