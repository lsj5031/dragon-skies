import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { launch, open } from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
process.env.ORIGIN='http://127.0.0.1:5297';
const report={status:'RUNNING'},save=()=>writeFileSync(resolve(out,'owner.json'),JSON.stringify(report,null,2));
const browser=await launch(),timer=setTimeout(()=>browser.process()?.kill('SIGTERM'),480000);timer.unref();
try {
  const page=await open(browser,'/src/assettrial/combinedflow46.html?q=high&fold=compact&membrane=pleat');
  await page.waitForFunction('window.__combinedflow46Ready',{polling:100});
  const path=resolve(out,'first-working-frame.png');await page.screenshot({path});
  report.first={path,at:new Date().toISOString(),sha256:createHash('sha256').update(readFileSync(path)).digest('hex'),
    state:await page.evaluate(()=>({time:__setTime(0),controls:{...__dragon.instance.controls},
      camera:{p:__three.camera.position.toArray(),q:__three.camera.quaternion.toArray()},
      coast:__world.map.coast.state.status,atrium:__world.map.group.userData.atrium36State.status}))};save();
  report.geometry=await page.evaluate(async()=>{
    const {Dragon}=await import('/src/dragon/dragon.js');
    const {createCompactFoldTrial,createMembraneReadTrial}=await import('/src/assettrial/compactfold45.js');
    const a=new Dragon({lod:'near'}),b=new Dragon({lod:'near'});
    const baseline=createCompactFoldTrial(a),candidate=createMembraneReadTrial(b);
    baseline.setEnabled(true);candidate.setEnabled(true);
    const rows=[],eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
    for(const fold of [0,.7,.8394292560660658,.96,1]){
      a.controls.wingFold=b.controls.wingFold=fold;a.repose(0);b.repose(0);
      let pinnedError=0,delta=0;
      for(let s=0;s<2;s++){
        const x=a.wings[s].mem,y=b.wings[s].mem;
        const p=x.geometry.attributes.position.array,q=y.geometry.attributes.position.array;
        for(let i=0;i<p.length;i++){
          delta=Math.max(delta,Math.abs(p[i]-q[i]));
          const vertex=Math.floor(i/3),column=Math.floor(vertex/x.spans),row=vertex%x.spans;
          if(column%x.cols===0||row===0||row===x.spans-1)pinnedError=Math.max(pinnedError,Math.abs(p[i]-q[i]));
        }
      }
      rows.push({fold,pinnedError,delta,
        topology:a.wings.every((w,s)=>eq(Array.from(w.mem.geometry.index.array),Array.from(b.wings[s].mem.geometry.index.array))),
        paint:a.wings.every((w,s)=>eq(Array.from(w.mem.geometry.attributes.color.array),Array.from(b.wings[s].mem.geometry.attributes.color.array))),
        armExact:a.wings.every((w,s)=>eq(Array.from(w.memArm.geometry.attributes.position.array),Array.from(b.wings[s].memArm.geometry.attributes.position.array))),
        fingersExact:eq(a.rig.j.wings.map(w=>w.fingers.map(f=>f.map(p=>p.toArray()))),
          b.rig.j.wings.map(w=>w.fingers.map(f=>f.map(p=>p.toArray()))))});
    }
    candidate.setEnabled(false);baseline.setEnabled(false);a.repose(0);b.repose(0);
    const restored=a.wings.every((w,s)=>eq(Array.from(w.mem.geometry.attributes.position.array),
      Array.from(b.wings[s].mem.geometry.attributes.position.array)));
    const methodsRestored=b.wings.every(w=>!Object.hasOwn(w.mem,'update'));
    candidate.setEnabled(true);
    const successor=function(){},mem=b.wings[0].mem;mem.update=successor;
    candidate.dispose();
    return {rows,restored,methodsRestored,successorPreserved:mem.update===successor,
      disposed:candidate.state.disposed&&!candidate.state.enabled};
  });save();
  for(const r of report.geometry.rows){
    assert.equal(r.pinnedError,0);assert(r.topology&&r.paint&&r.armExact&&r.fingersExact);
    if(r.fold<=.7)assert.equal(r.delta,0);else assert(r.delta>.01);
  }
  for(const k of ['restored','methodsRestored','successorPreserved','disposed'])assert(report.geometry[k],k);
  report.context=await page.evaluate(async()=>{
    const api=__combinedflow46,d=api.dragon,canvas=__three.renderer.domElement;
    const registration=d.flight.collision.useExactLimbSupport;
    const ext=__three.renderer.getContext().getExtension('WEBGL_lose_context');
    if(!ext)throw Error('actual context extension required');
    await new Promise((resolve,reject)=>{
      const t=setTimeout(()=>reject(Error('context loss timeout')),10000);
      canvas.addEventListener('webglcontextlost',()=>{clearTimeout(t);resolve();},{once:true});ext.loseContext();
    });
    const lost=!api.fold.state.enabled&&d.wings.every(w=>!Object.hasOwn(w.mem,'update'));
    await new Promise((resolve,reject)=>{
      const t=setTimeout(()=>reject(Error('context restore timeout')),20000);
      canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(t);resolve();},{once:true});
      setTimeout(()=>ext.restoreContext(),100);
    });
    const replaced=registration!==d.flight.collision.useExactLimbSupport;
    const restored=api.fold.state.enabled===!replaced;
    api.dispose();api.dispose();api.setFoldEnabled(true);
    return {lost,replaced,restored,disposed:api.state.disposed&&!api.fold.state.enabled&&
      d.wings.every(w=>!Object.hasOwn(w.mem,'update'))};
  });save();
  assert(report.context.lost&&report.context.restored&&report.context.disposed);
  report.status='PASS';save();console.log(JSON.stringify(report));
}catch(e){report.status='FAIL';report.error=e.stack;save();throw e;}
finally{clearTimeout(timer);await browser.close();}
