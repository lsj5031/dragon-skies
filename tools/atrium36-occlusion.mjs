import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {launch,open} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const report={renderer:'headless deterministic, not native input/GPU/FPS',captures:[]};
const b=await launch();
try{
  for(const mode of ['candidate','baseline']){
    const page=await open(b,'/src/assettrial/atrium36.html?q=high'+(mode==='baseline'?'&courtyard=0':''));
    await page.waitForFunction('!!__world.map.group.userData.atrium36Enter',{polling:100,timeout:60000});
    await page.evaluate(()=>{__world.map.group.userData.atrium36Enter();__pause(true);__key('shift',true);});
    for(let i=0;i<7;i++){
      const state=await page.evaluate(i=>{
        if(i){__pause(false);for(let j=0;j<3;j++)__advanceFrame(.1);__pause(true);}
        const {THREE,camera,scene,renderer}=__three,p=__dragon.state.position;
        let floor=-Infinity;
        for(let dx=-87.5;dx<=87.5;dx+=2.5)for(let dz=-87.5;dz<=87.5;dz+=2.5)floor=Math.max(floor,__ground(-425+dx,400+dz));
        floor+=.03;
        camera.fov=55;camera.updateProjectionMatrix();
        __cam([-460,floor+22,414],[-435,floor+14,400]);renderer.render(scene,camera);
        const g=__world.map.group.getObjectByName('courtyard35-sponza'),samples=[];
        const box=new THREE.Box3().setFromObject(__dragon.instance.group,true);
        for(let j=0;j<11;j++){
          const target=new THREE.Vector3(box.min.x+(box.max.x-box.min.x)*j/10,p.y,p.z);
          const length=target.distanceTo(camera.position);
          const hit=g?new THREE.Raycaster(camera.position,target.clone().sub(camera.position).normalize(),0,length).intersectObject(g,true)[0]:null;
          samples.push(hit?{distance:hit.distance,mesh:hit.object.name}:null);
        }
        const rays={};
        if(g)for(const [name,dir]of Object.entries({left:[0,0,-1],right:[0,0,1],down:[0,-1,0],up:[0,1,0]})){
          rays[name]=new THREE.Raycaster(p,new THREE.Vector3(...dir),0,200).intersectObject(g,true)[0]?.distance??null;
        }
        return {matched:{time:__setTime(0),position:p.toArray(),controls:{...__dragon.instance.flight.controls},
          camera:[camera.position.toArray(),camera.quaternion.toArray(),camera.fov],
          lights:scene.children.filter(o=>o.isLight).map(l=>[l.type,l.color.getHexString(),l.intensity,l.position.toArray()])},
          samples,rays,scene:g?.userData.state};
      },i);
      const stateSHA256=hash(JSON.stringify(state.matched));
      if(mode==='baseline')assert.equal(stateSHA256,report.captures.find(c=>c.mode==='candidate'&&c.i===i).stateSHA256);
      const path=resolve(out,`${mode}-${i}.png`);await page.screenshot({path});
      report.captures.push({mode,i,state,stateSHA256,path,sha256:hash(readFileSync(path))});
      writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));console.log(mode,i,state.samples.filter(Boolean).length);
    }
    await page.close();
  }
  const counts=report.captures.filter(c=>c.mode==='candidate').map(c=>c.state.samples.filter(Boolean).length);
  assert(counts.some(n=>n>0)&&counts.some(n=>n<11),'actual partial architectural occlusion samples');
  report.status='PASS';
}catch(e){report.status='FAIL';report.error=e.stack;throw e;}
finally{writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));await b.close();}
