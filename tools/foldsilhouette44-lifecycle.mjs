import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch } from './atrium36-browser.mjs';

assert.equal(process.env.ORIGIN,'http://127.0.0.1:5287');
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch();
const watchdog=setTimeout(()=>void browser.close(),480000);watchdog.unref();
try{
  const page=await browser.newPage();
  await page.goto(process.env.ORIGIN+'/courtyard35/ATTRIBUTION.md');
  const report=await page.evaluate(async()=>{
    const {Dragon}=await import('/src/dragon/dragon.js');
    const {createFoldSilhouetteTrial}=await import('/src/assettrial/foldsilhouette44.js');
    const a=new Dragon({lod:'near'}),b=new Dragon({lod:'near'});
    const original=a.rig._poseWing,trial=createFoldSilhouetteTrial(a);
    const mesh=d=>d.wings.flatMap(w=>[w.mem,w.memArm,w.lead,...w.fingers])
      .map(m=>Array.from(m.geometry.attributes.position.array));
    const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
    a.controls.wingFold=b.controls.wingFold=1;
    a.repose(0);b.repose(0);
    const off=mesh(a),defaultEqual=same(off,mesh(b));
    trial.setEnabled(false);trial.setEnabled(true);trial.setEnabled(true);
    a.repose(0);b.repose(0);
    const enabledDifferent=!same(off,mesh(a)),otherInstanceUnchanged=same(off,mesh(b));
    const controlsUnchanged=same(a.controls,b.controls);
    trial.setEnabled(false);trial.setEnabled(false);a.repose(0);
    const restoredEqual=same(off,mesh(a)),inheritedRestored=!Object.hasOwn(a.rig,'_poseWing');
    trial.setEnabled(true);
    a.controls.wingFold=b.controls.wingFold=0;a.repose(0);b.repose(0);
    const unfoldedExact=same(mesh(a),mesh(b));
    // Sample infinitesimal neighbours at both smoothstep boundaries.
    const boundary=[];
    for(const f of [.70,.96]){
      a.controls.wingFold=f-1e-7;a.repose(0);const before=mesh(a).flat();
      a.controls.wingFold=f+1e-7;a.repose(0);const after=mesh(a).flat();
      boundary.push({fold:f,maxDelta:Math.max(...before.map((v,i)=>Math.abs(v-after[i])))});
    }
    const head=a.rig.j.head.pos.toArray();
    trial.dispose();trial.dispose();trial.setEnabled(true);a.repose(0);
    return {defaultEqual,enabledDifferent,otherInstanceUnchanged,controlsUnchanged,restoredEqual,
      inheritedRestored,unfoldedExact,boundary,disposed:trial.state.disposed,disabled:!trial.state.enabled,
      methodRestored:a.rig._poseWing===original,headUnchanged:same(head,a.rig.j.head.pos.toArray())};
  });
  writeFileSync(resolve(out,'lifecycle.json'),JSON.stringify(report,null,2));
  for(const [key,value]of Object.entries(report))if(key!=='boundary')assert.equal(value,true,key);
  assert(report.boundary.every(b=>b.maxDelta<1e-4),'continuous folded blend');
  console.log(JSON.stringify(report));
}finally{clearTimeout(watchdog);await browser.close();}
