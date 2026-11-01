import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch, open } from './atrium36-browser.mjs';
assert.equal(process.env.ORIGIN,'http://127.0.0.1:5303');
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={pass:false,checks:[],note:'Numerical rig probes only, not capture poses or collision acceptance.'};
const browser=await launch(),child=browser.process();
let progress=Date.now(),closing;
const close=()=>closing??=(async()=>{
  const guard=setTimeout(()=>child?.kill('SIGTERM'),5000);
  try{await browser.close();}finally{clearTimeout(guard);}
})();
const stale=setInterval(()=>{if(Date.now()-progress>480000)void close();},1000);
const bound=setTimeout(()=>void close(),1200000);
try {
  const page=await open(browser,'/?q=high&wingAsset=cethiel-motion');
  await page.evaluate(async()=>{await __authoredMotion51.ready;});
  report.numeric=await page.evaluate(async()=>{
    const T=__three.THREE,t=__authoredMotion51,d=__dragon.instance;
    if(t.state.status!=='loaded')throw Error(JSON.stringify(t.state));
    const data=await fetch('/authoredmotion51/wings.json').then(r=>r.json());
    const meshes=[];t.group.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o);});
    t.setPose('rest');__cam();
    let restError=0,weightError=0,pivotError=0,axisError=0;
    const p=new T.Vector3(),q=new T.Vector3();
    for(const mesh of meshes) {
      const w=data.wings.find(w=>mesh.name.endsWith('-'+w.side));
      for(let i=0;i<126;i++) {
        mesh.getVertexPosition(i,p);
        q.fromBufferAttribute(mesh.geometry.attributes.position,i);
        restError=Math.max(restError,p.distanceTo(q));
        const influences=Object.entries(w.corners[i].weights);
        for(let k=0;k<4;k++) {
          const index=mesh.geometry.attributes.skinIndex.array[i*4+k];
          const weight=mesh.geometry.attributes.skinWeight.array[i*4+k];
          if(k<influences.length && mesh.skeleton.bones[index].name!==influences[k][0])
            throw Error('Source joint ID changed');
          weightError=Math.max(weightError,Math.abs(weight-(influences[k]?.[1]??0)));
        }
      }
    }
    t.setPose('live');__cam();
    for(const mesh of meshes) for(const bone of mesh.skeleton.bones) {
      const match=/^wing_(lower|upper)_([LR])$/.exec(bone.name);if(!match)continue;
      const w=d.rig.j.wings[match[2]==='L'?0:1];
      const from=match[1]==='lower'?w.shoulder:w.elbow;
      const to=match[1]==='lower'?w.elbow:w.wrist;
      bone.getWorldPosition(p);d.group.localToWorld(q.copy(from));
      pivotError=Math.max(pivotError,p.distanceTo(q));
      p.set(0,1,0).transformDirection(bone.matrixWorld);
      q.subVectors(to,from).transformDirection(d.group.matrixWorld);
      axisError=Math.max(axisError,p.distanceTo(q));
    }
    const controls={...d.controls},time=__setTime(0);
    const sample=fold=>{
      d.rig.pose({...controls,wingFold:fold},time);t.update();
      return meshes.flatMap(mesh=>Array.from({length:126},(_,i)=>
        mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld).toArray()));
    };
    const distances=(a,b)=>Math.max(...a.map((p,i)=>Math.hypot(...p.map((v,k)=>v-b[i][k]))));
    const around=[];
    for(const epsilon of [.001,.0001,.00001])
      around.push({epsilon,maxVertexDelta:distances(sample(.96-epsilon),sample(.96+epsilon))});
    const sweep=[];for(let fold=0;fold<=1.0001;fold+=.01) {
      const points=sample(fold);if(!points.flat().every(Number.isFinite))throw Error('Nonfinite skin');
      if(!t.state.showing || meshes.some(m=>!m.visible))throw Error('Imported wing handoff');
      sweep.push({fold,points});
    }
    d.rig.pose(controls,time);t.update();
    const maxAdjacent=Math.max(...sweep.slice(1).map((s,i)=>distances(s.points,sweep[i].points)));
    const skeletons=meshes.map(m=>m.skeleton),boneTextures=skeletons.map(s=>s.boneTexture);
    let skeletonDispose=0;
    for(const s of skeletons){const dispose=s.dispose.bind(s);s.dispose=()=>{skeletonDispose++;dispose();};}
    t.dispose();t.dispose();t.setEnabled(true);
    return {restError,weightError,pivotError,axisError,around,maxAdjacent,
      sweepCount:sweep.length,skinCount:meshes.length,skeletonDispose,
      skeletonTexturesReleased:skeletons.every(s=>s.boneTexture===null),
      allocatedBoneTextures:boneTextures.filter(Boolean).length};
  });
  progress=Date.now();
  const n=report.numeric;
  for(const [name,ok] of [
    ['actual Three.js bind-rest skin identity',n.restError<.0001],
    ['unchanged actual GPU attribute weights and IDs',n.weightError<.0000001],
    ['all author wing pivots follow original live shoulder/elbow',n.pivotError<.000001],
    ['all author bind Y axes follow original live segments',n.axisError<.000001],
    ['no binary .96 discontinuity',n.around[2].maxVertexDelta<n.around[0].maxVertexDelta*.02],
    ['101 finite full-fold samples retain both acquired wings',n.sweepCount===101&&n.skinCount===2],
    ['owned skeleton disposal once each',n.skeletonDispose===2&&n.skeletonTexturesReleased],
  ]) {assert(ok,name);report.checks.push(name);}
  report.pass=true;console.log(JSON.stringify(report,null,2));
}catch(error){report.error=error.stack;throw error;}
finally{
  clearInterval(stale);clearTimeout(bound);
  writeFileSync(resolve(out,'skin.json'),JSON.stringify(report,null,2));await close();
}
