import puppeteer from 'puppeteer-core';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out=process.argv[2];assert(out?.startsWith('/'));mkdirSync(out,{recursive:true});
const report={samples:[],errors:[]};
const browser=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-gpu','--use-angle=metal','--mute-audio'],protocolTimeout:120000});
try{
 const page=await browser.newPage();await page.setViewport({width:1280,height:760});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 let failAsset=false;
 await page.setRequestInterception(true);
 page.on('request',async r=>{
  if(failAsset&&r.url().includes('namaqualand_boulder_02.bin')){
   setTimeout(()=>r.abort().catch(()=>{}),200);
  }else if(process.env.BASELINE&&new URL(r.url()).pathname==='/src/world/collision.js'){
   const served=await(await fetch(r.url())).text();
   await r.respond({status:200,contentType:'application/javascript',body:readFileSync(process.env.BASELINE,'utf8').replace(/^import .*;$/m,served.split('\n')[0])});
  }else await r.continue();
 });
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.goto('http://127.0.0.1:5197/?q=high',{waitUntil:'networkidle0'});
 await page.waitForFunction('window.__ready',{polling:100});
 await page.evaluate(async()=>{
  __pause(true);await __world.collision.assetsReady;await __renderingReadyPromise;
  const T=__three.THREE,grid=new Map(),size=2,v=()=>new T.Vector3(),key=(x,z)=>`${x},${z}`;
  // Independent index of rendered geometry. No production collider helpers.
  for(const root of [__world.map.terrain,__world.map.coast.group]){
   root.updateMatrixWorld(true);
   root.traverse(o=>{
    if(!o.isMesh)return;const p=o.geometry.attributes.position,idx=o.geometry.index;
    for(let i=0,n=idx?idx.count:p.count;i<n;i+=3){
     const ps=[0,1,2].map(j=>v().fromBufferAttribute(p,idx?idx.getX(i+j):i+j).applyMatrix4(o.matrixWorld));
     const rec={ps,tri:new T.Triangle(...ps),box:new T.Box3().setFromPoints(ps),terrain:root===__world.map.terrain};
     const {min,max}=rec.box;
     for(let x=Math.floor(min.x/size);x<=Math.floor(max.x/size);x++)
      for(let z=Math.floor(min.z/size);z<=Math.floor(max.z/size);z++){
       const k=key(x,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(rec);
      }
    }
   });
  }
  const hit=v(),dir=v(),ray=new T.Ray();
  window.geometryMeasure=()=>{
   const d=__dragon.instance;d.group.updateMatrixWorld(true);
   let rockCrossings=0,terrainCrossings=0,triangles=0,minTerrain=Infinity,wingTriangles=0;
   d.group.traverseVisible(o=>{
    if(!o.isMesh)return;const p=o.geometry.attributes.position,idx=o.geometry.index;
    for(let i=0,n=idx?idx.count:p.count;i<n;i+=3){
     const ps=[0,1,2].map(j=>v().fromBufferAttribute(p,idx?idx.getX(i+j):i+j).applyMatrix4(o.matrixWorld));
     const box=new T.Box3().setFromPoints(ps),found=new Set();triangles++;
     if(/wing|finger|lead|membrane/i.test(o.name))wingTriangles++;
     for(let x=Math.floor(box.min.x/size);x<=Math.floor(box.max.x/size);x++)
      for(let z=Math.floor(box.min.z/size);z<=Math.floor(box.max.z/size);z++)
       for(const rec of grid.get(key(x,z))??[])found.add(rec);
     for(const rec of found){
      if(rec.terrain)for(const q of ps){
       const [a,b,c]=rec.ps,den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);
       if(Math.abs(den)<1e-12)continue;
       const u=((b.z-c.z)*(q.x-c.x)+(c.x-b.x)*(q.z-c.z))/den;
       const w=((c.z-a.z)*(q.x-c.x)+(a.x-c.x)*(q.z-c.z))/den;
       if(u>=-1e-8&&w>=-1e-8&&u+w<=1+1e-8)minTerrain=Math.min(minTerrain,q.y-(u*a.y+w*b.y+(1-u-w)*c.y));
      }
      if(!box.intersectsBox(rec.box))continue;
      let crossed=false;
      for(const [a,b]of [[ps,rec.ps],[rec.ps,ps]]){
       for(let j=0;j<3;j++){
        const start=a[j],end=a[(j+1)%3],len=start.distanceTo(end);
        if(len<1e-10)continue;ray.set(start,dir.copy(end).sub(start).normalize());
        if(ray.intersectTriangle(...b,false,hit)){
         const dist=start.distanceTo(hit);
         if(dist>1e-5&&dist<len-1e-5){crossed=true;break;}
        }
       }
       if(crossed)break;
      }
      if(crossed){if(rec.terrain)terrainCrossings++;else rockCrossings++;}
     }
    }
   });
   return{triangles,wingTriangles,rockCrossings,terrainCrossings,minTerrain,bodyInside:__world.collision.insideAbove(d.flight.position),position:d.flight.position.toArray()};
  };
 });
 // Find an actual whole-rig wing-only strike against the acquired scan.
 report.search=await page.evaluate(()=>{
  const d=__dragon.instance,c=__world.collision,f=d.flight;
  const T=__three.THREE,rock=__world.map.coast.group.children[0],box=new T.Box3().setFromObject(rock);
  let trials=0;const attempts=[];
  for(const x of [45,50,55,60,65,70,75])for(const z of [575,580,585,590,595,600]){
   const ray=new T.Raycaster(new T.Vector3(x,box.max.y+10,z),new T.Vector3(0,-1,0));
   const hit=ray.intersectObject(rock,true)[0];if(!hit)continue;
   __teleport(60,80,650,0);__pose({flapPhase:0,flapAmp:0});
   d.group.updateMatrixWorld(true);
   let wing,far=0;
   d.group.traverse(o=>{
    if(!o.name.startsWith('membrane'))return;
    const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
     const q=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld),dist=q.distanceTo(f.position);
     if(dist>far){far=dist;wing=q;}
    }
   });
   const shift=hit.point.clone().sub(wing);shift.y-=.05;
   f.position.add(shift);d.group.position.add(shift);d.group.updateMatrixWorld(true);
   const entry=f.position.toArray(),bodyClear=c.nearest(f.position,3.4)<0;
   c.beginStep(f);const result=c.protectObject(d.group,f);trials++;
   attempts.push({entry,bodyClear,result,far,hit:hit.point.toArray()});
   if(result.pushes>0&&bodyClear)return{trials,entry,result,wingDistance:far};
  }
  return{trials,attempts,box:{min:box.min.toArray(),max:box.max.toArray()}};
 });
 assert(report.search.entry,'must exercise actual off-body full-rig rock contact');
 report.recovery=await page.evaluate(()=>{
  const d=__dragon.instance,c=__world.collision,steps=[];
  for(let i=0;i<30;i++){const r=c.protectObject(d.group,d.flight);steps.push(r);if(r.displacement<.001)break;}
  return steps;
 });
 for(const name of ['wing','body','flat','slope']){
  if(name==='body')report.body=await page.evaluate(()=>{
   const T=__three.THREE,rock=__world.map.coast.group.children[0],box=new T.Box3().setFromObject(rock);
   const ray=new T.Raycaster(new T.Vector3(60,box.max.y+10,588),new T.Vector3(0,-1,0));
   const hit=ray.intersectObject(rock,true)[0];if(!hit)throw Error('missing scan face');
   const d=__dragon.instance,f=d.flight;f.position.copy(hit.point).y+=1;
   const result=__world.collision.resolve(f,1/120);
   __teleport(...f.position.toArray(),0);
   for(let i=0;i<20;i++)__world.collision.protectObject(d.group,f);
   return{contact:!!result,depth:result?.depth};
  });
  if(name==='flat'||name==='slope')await page.evaluate(name=>{
   const [x,y,z]=name==='flat'?[412.1839192708333,11.243189811706543,-298.7356262207031]:[389.42528279622394,12.355510075887043,-298.7356262207031];
   __teleport(x,y+4,z,0);const d=__dragon.instance,f=d.flight;f.speed=0;f.pitch=f.roll=0;f._snapshot();f.perch();d._supportBlend=0;
   for(let i=0;i<360;i++){__world.collision.beginStep(f);d.update(1/120);__world.collision.protectObject(d.group,f);}
  },name);
  const m=await page.evaluate(()=>geometryMeasure());report.samples.push({name,...m});
  await page.evaluate(()=>{const p=__dragon.instance.flight.position;__cam([p.x+15,p.y+16,p.z+16],[p.x,p.y,p.z]);});
  await page.screenshot({path:out+'/'+name+'.png'});
  if(name==='flat'||name==='slope'){
   await page.evaluate(()=>{const p=__dragon.instance.flight.position;__cam([p.x-12,p.y+4,p.z-3],[p.x,p.y-.4,p.z]);});
   await page.screenshot({path:out+'/'+name+'-reverse.png'});
  }
  writeFileSync(out+'/report.json',JSON.stringify(report,null,2));
  assert.equal(m.rockCrossings,0,name+' exact rock triangle crossings');
  assert.equal(m.terrainCrossings,0,name+' exact terrain triangle crossings');
  assert(m.minTerrain>=-1e-5,name+' all rendered vertices above rendered terrain');
  assert(!m.bodyInside);
 }
 assert(report.body.contact);assert.deepEqual(report.errors,[]);
 failAsset=true;
 report.lifecycle=await page.evaluate(async()=>{
  const {createCoastalBoulders}=await import('/src/world/coastal-boulders.js');
  const coast=createCoastalBoulders({heightAt:__world.map.heightAt,timeoutMs:25});
  await coast.ready;
  const result={fallback:coast.state.status,error:coast.state.error,placements:coast.group.children.length,visible:coast.group.visible};
  coast.dispose();
  const resources=new Set();let events=0;
  __world.map.coast.group.traverse(o=>{
   for(const r of [o.geometry,o.material,...Object.values(o.material??{}).filter(v=>v?.isTexture)].filter(Boolean))
    if(!resources.has(r)){resources.add(r);r.addEventListener('dispose',()=>events++);}
  });
  __world.map.coast.dispose();return{...result,resources:resources.size,events};
 });
 assert.equal(report.lifecycle.fallback,'fallback');assert.match(report.lifecycle.error,/timed out/);
 assert.equal(report.lifecycle.placements,3);assert.equal(report.lifecycle.visible,false);
 assert.equal(report.lifecycle.resources,report.lifecycle.events);
 console.log(JSON.stringify(report));
}catch(e){report.failure=e.stack;console.error(e);process.exitCode=1;}
finally{writeFileSync(out+'/report.json',JSON.stringify(report,null,2));await browser.close();}
