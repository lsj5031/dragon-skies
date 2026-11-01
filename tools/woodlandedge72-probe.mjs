import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch();
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 await page.goto('http://127.0.0.1:5349/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 const report=await page.evaluate(async()=>{
  const h=__canopy64,g=h.game,{THREE:T,camera}=g.__three;
  await h.load({woodland71:true});h.show(true);
  const y=g.__ground(24,584);g.__cam([32,y+10,593],[24,y+10,584]);
  const forest=g.__world.map.group.getObjectByName('forest'),ray=new T.Raycaster(),m=new T.Matrix4();
  const samples=[];
  for(const [x,py] of [[160,450],[170,550],[180,350],[50,430],[250,460],[350,460],[100,500]]){
   ray.setFromCamera(new T.Vector2(x/800-1,1-py/450),camera);
   const hit=ray.intersectObject(forest,false)[0];
   if(hit){forest.getMatrixAt(hit.instanceId,m);samples.push({pixel:[x,py],index:hit.instanceId,
    position:[m.elements[12],m.elements[13],m.elements[14]],distance:hit.distance,
    yaw:Math.atan2(m.elements[8],m.elements[10])});}
  }
  return {samples,positions:h.trial.state.woodland71.positions,near:h.trial.state.placements.filter(p=>p.kind.includes('fir'))};
 });
 writeFileSync(resolve(out,'probe.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report.samples));
}finally{await browser.close();}
