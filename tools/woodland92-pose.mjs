import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});const browser=await launch();
try{
 const page=await browser.newPage();await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.setRequestInterception(true);page.on('request',r=>r.url().includes('/@vite/client')?void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'}):void r.continue());
 await page.goto('http://127.0.0.1:5351/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 const report=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game,s=await h.load({woodland91:true});if(s.status!=='loaded')throw Error(s.error);
  const T=await import('/node_modules/three/build/three.module.js'),mesh=h.trial.group.getObjectByName('woodland91-authored-litter').children[0].children[0],p=mesh.geometry.attributes.position;
  const x=22.4,z=583,e=.5,n=new T.Vector3(g.__ground(x-e,z)-g.__ground(x+e,z),2*e,g.__ground(x,z-e)-g.__ground(x,z+e)).normalize();
  const base=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-.2)),v=new T.Vector3(),candidates=[];
  const grid=new Map(),height=(wx,wz)=>{
   const ix=Math.floor(wx*5),iz=Math.floor(wz*5),fx=wx*5-ix,fz=wz*5-iz;
   const at=(a,b)=>{const key=a+','+b;if(!grid.has(key))grid.set(key,g.__ground(a/5,b/5));return grid.get(key);};
   return (at(ix,iz)*(1-fx)+at(ix+1,iz)*fx)*(1-fz)+(at(ix,iz+1)*(1-fx)+at(ix+1,iz+1)*fx)*fz;
  };
  function measure(roll,pitch,stride,exact=false){
   const q=base.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),pitch)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),roll));
   const bins=Array(6).fill(Infinity);let bottom=Infinity;
   for(let i=0;i<p.count;i+=stride){v.fromBufferAttribute(p,i).applyQuaternion(q);const gap=v.y-(exact?g.__ground(x+v.x,z+v.z):height(x+v.x,z+v.z));bottom=Math.min(bottom,gap);const sx=p.getX(i);if(sx>-1.5&&sx<1.5){const k=Math.min(5,Math.floor((sx+1.5)/.5));bins[k]=Math.min(bins[k],gap);}}
   const gaps=bins.map(v=>v-bottom),near=gaps.filter(v=>v<.06).length;
   return {roll,pitch,gaps,near,score:gaps.reduce((a,b)=>a+b,0)/6+Math.max(...gaps)*.3-near*.025};
  }
  for(let r=0;r<35;r++)for(let t=0;t<23;t++)candidates.push(measure(3.1+r*.035,-.1+t*.02,8));
  candidates.sort((a,b)=>a.score-b.score);
  const final=candidates.slice(0,12).map(c=>measure(c.roll,c.pitch,1,true)).sort((a,b)=>a.score-b.score);
  h.dispose();return {candidates:candidates.length,sourceVertices:p.count,gridSamples:grid.size,final};
 });
 writeFileSync(resolve(out,'terrain-pose.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser.close();}
