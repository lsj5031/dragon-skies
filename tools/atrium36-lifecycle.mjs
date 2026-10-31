import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {launch,open} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const report={renderer:'headless SwiftShader; lifecycle only',modes:{}},b=await launch();
try{
  for(const mode of ['abort','decode','timeout','cancel','context']){
    const p=await open(b,'/src/assettrial/atrium36.html?q=high',mode);
    await p.waitForFunction('!!__world.map.group.userData.atrium36Ready',{polling:100,timeout:30000});
    if(mode==='cancel')await p.evaluate(()=>__world.map.group.getObjectByName('courtyard35-sponza').removeFromParent());
    const info=report.modes[mode]=await p.evaluate(async mode=>{
      const state=await __world.map.group.userData.atrium36Ready;
      const g=__world.map.group.getObjectByName('courtyard35-sponza');
      const info={state:{...state},coast:__world.map.coast.state,visible:g?.visible??false,collision:__world.collision.triCount};
      if(mode==='context'&&state.status==='loaded'){
        const resources=new Set();
        g.traverse(o=>{
          if(o.geometry)resources.add(o.geometry);
          for(const m of [o.material].flat().filter(Boolean)){
            resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
          }
        });
        const counts=new Map([...resources].map(r=>[r,0]));
        for(const r of resources)r.addEventListener('dispose',()=>counts.set(r,counts.get(r)+1));
        const {renderer}=__three,ext=renderer.getContext().getExtension('WEBGL_lose_context');
        const lost=new Promise(r=>renderer.domElement.addEventListener('webglcontextlost',r,{once:true}));
        ext.loseContext();await lost;
        const restored=new Promise(r=>renderer.domElement.addEventListener('webglcontextrestored',r,{once:true}));
        setTimeout(()=>ext.restoreContext(),100);await restored;
        g.userData.dispose();
        info.after={status:state.status,counts:[...counts.values()],visible:g.visible,
          collision:__world.collision.triCount,creditRemoved:!document.body.textContent.includes('Scene trial:')};
      }
      return info;
    },mode);
    assert.equal(info.coast.status,'loaded');
    if(mode==='context'){
      assert.equal(info.state.status,'loaded');assert.equal(info.after.status,'disposed');
      assert(info.after.counts.length>400&&info.after.counts.every(n=>n===1));
      assert(!info.after.visible&&info.after.creditRemoved);
      assert.equal(info.after.collision,info.collision-info.state.collisionTriangles);
    }else{
      assert.equal(info.state.status,mode==='cancel'?'disposed':'fallback');
      assert.equal(info.visible,false);assert.equal(info.collision,340933);
    }
    await p.close();writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));console.log(mode,'PASS');
  }
  report.status='PASS';
}catch(e){report.status='FAIL';report.error=e.stack;throw e;}
finally{writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));await b.close();}
