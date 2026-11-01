import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './woodlanddepth71-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const browser=await launch(),report={checks:[],captures:[],errors:[],
 mode:'Original game WebGL canvas PNG, full1600x900, no HUD/inspector; synchronous render/readback, not compositor screenshots or GPU/FPS'};
const save=()=>writeFileSync(resolve(out,'captures.json'),JSON.stringify(report,null,2));
try{
 const page=await browser.newPage();await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
 await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.setRequestInterception(true);
 page.on('request',r=>r.url().includes('/@vite/client')?
  void r.respond({status:200,contentType:'application/javascript',body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'}):void r.continue());
 await page.goto('http://127.0.0.1:5349/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction('window.__canopy64',{timeout:90000,polling:100});
 for(const view of ['whole','crown','ground']){
  let before;
  for(const candidate of [false,true]){
   const result=await page.evaluate(async({view,candidate})=>{
    const h=__canopy64,g=h.game,{renderer:r,camera:c,scene}=g.__three;
    const start=performance.now(),s=await h.load(candidate?{woodland72:true}:{woodland71:true});
    if(s.status!=='loaded'||s.showing)throw Error(s.error??'Load must stay OFF');
    const batches=h.trial.group.children.filter(o=>o.isInstancedMesh);
    if(batches.length!==4||batches.some(b=>b.count!==40))throw Error('Actual source budget violated');
    const time=g.__setTime(0);r.getContext().finish();
    h.trial.show(true);
    const y=g.__ground(24,584);
    if(view==='whole')g.__cam([49,28,626],[24,12,586]);
    else if(view==='crown')g.__cam([32,y+10,593],[24,y+10,584]);
    else g.__cam([31,12,609],[23,8,588]);
    r.getContext().finish();
    const png=r.domElement.toDataURL('image/png'),d=g.__dragon.instance;
    return {png,elapsedMs:performance.now()-start,asset:s,
     render:{...r.info.render},memory:{...r.info.memory},
     state:{time,camera:[c.position.toArray(),c.quaternion.toArray(),c.projectionMatrix.toArray()],
      hero:[d.group.position.toArray(),d.group.quaternion.toArray(),{...d.controls}],
      body:Array.from(d.bodyMesh.geometry.attributes.position.array),
      lights:scene.children.filter(o=>o.isLight).map(o=>[o.type,o.position.toArray(),o.color.toArray(),o.intensity]),
      collision:g.__world.collision.triCount,geometry:g.__world.map.terrain.geometry.uuid}};
   },{view,candidate});
   const bytes=Buffer.from(result.png.split(',')[1],'base64');delete result.png;
   assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
   result.state.body=createHash('sha256').update(JSON.stringify(result.state.body)).digest('hex');
   const name=view+'-'+(candidate?'after72':'before71'),file=resolve(out,name+'.png');
   writeFileSync(file,bytes);report.captures.push({name,file,...result,utc:new Date().toISOString(),
    sha256:createHash('sha256').update(bytes).digest('hex')});save();
   if(!candidate)before=result.state;else{assert.deepEqual(result.state,before);
    report.checks.push('same camera/time/hero/body/lights/collision/terrain '+view);save();}
  }
 }
 assert.equal(report.errors.length,0);report.pass=true;
}catch(e){report.pass=false;report.error=e.stack;process.exitCode=1;}
finally{
 save();console.log(JSON.stringify({pass:report.pass,checks:report.checks,error:report.error}));
 const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);
 try{await browser.close();}finally{clearTimeout(guard);}
}
