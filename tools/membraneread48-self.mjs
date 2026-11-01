/** Bounded interior-piercing diagnostic, not a global nonintersection proof. */
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { launch } from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch(),timer=setTimeout(()=>browser.process()?.kill('SIGTERM'),480000);timer.unref();
try{
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:5297/courtyard35/ATTRIBUTION.md');
  const rows=await page.evaluate(async()=>{
    const T=await import('/node_modules/.vite/deps/three.js');
    const {Dragon}=await import('/src/dragon/dragon.js');
    const {createCompactFoldTrial,createMembraneReadTrial}=await import('/src/assettrial/compactfold45.js');
    const d=new Dragon({lod:'near'}),rows=[];
    const dir=new T.Vector3(),ray=new T.Ray(),hit=new T.Vector3(),bary=new T.Vector3();
    const cuts=(a,b)=>{
      for(let e=0;e<3;e++){
        const length=dir.subVectors(a[(e+1)%3],a[e]).length();if(length<1e-7)continue;
        ray.set(a[e],dir.divideScalar(length));if(!ray.intersectTriangle(...b,false,hit))continue;
        const distance=hit.distanceTo(a[e]);T.Triangle.getBarycoord(hit,...b,bary);
        if(distance>1e-5&&distance<length-1e-5&&Math.min(bary.x,bary.y,bary.z)>1e-4)return true;
      }
      return false;
    };
    for(const fold of [.97,.8394292560660658])for(const mode of ['compact','pleat']){
      const trial=(mode==='compact'?createCompactFoldTrial:createMembraneReadTrial)(d);
      trial.setEnabled(true);d.controls.wingFold=fold;d.repose(0);
      const counts=d.wings.map(w=>{
        const g=w.mem.geometry,p=g.attributes.position,faces=[];
        for(let i=0;i<g.index.count;i+=3){
          const ids=[0,1,2].map(k=>g.index.getX(i+k));
          const points=ids.map(id=>new T.Vector3().fromBufferAttribute(p,id));
          faces.push({ids,p:points,box:new T.Box3().setFromPoints(points)});
        }
        let n=0;
        for(let i=0;i<faces.length;i++)for(let j=i+1;j<faces.length;j++){
          const a=faces[i],b=faces[j];
          if(a.ids.some(id=>b.ids.includes(id))||!a.box.intersectsBox(b.box))continue;
          if(cuts(a.p,b.p)||cuts(b.p,a.p))n++;
        }
        return n;
      });
      rows.push({fold,mode,counts});trial.dispose();
    }
    return rows;
  });
  writeFileSync(resolve(out,'self.json'),JSON.stringify({rows,
    note:'Same-sheet interior piercings only at two diagnostic poses; shared-vertex/coplanar/tube/body contacts excluded. Original OPEN membrane negatives are not closed.'},null,2));
  for(let i=0;i<rows.length;i+=2)assert(rows[i+1].counts.every((n,s)=>n<=rows[i].counts[s]),
    'candidate must not increase same-sheet interior piercings');
  console.log(JSON.stringify(rows));
}finally{clearTimeout(timer);await browser.close();}
