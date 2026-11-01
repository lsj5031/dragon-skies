import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch} from './atrium36-browser.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const report={checks:[],captures:[],errors:[],renderer:'Headless Chrome / SwiftShader; no GPU/FPS or CG claim'};
let last=Date.now(),browser;
function save(stage){last=Date.now();writeFileSync(resolve(out,'forest-checks.json'),JSON.stringify(report,null,2));console.log(stage);}
function check(name,value){assert(value,name);report.checks.push(name);save(name);}
const watch=setInterval(()=>{if(Date.now()-last>480000)void browser?.close();},1000);
try{
  browser=await launch();
  const page=await browser.newPage();
  await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
  await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.setRequestInterception(true);
  const requests=[];
  page.on('request',r=>{
    requests.push(r.url());
    if(r.url().includes('/@vite/client'))return void r.respond({status:200,contentType:'application/javascript',
      body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
    void r.continue();
  });
  save('navigate');
  await page.goto('http://127.0.0.1:5333/src/assettrial/canopysource64.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__canopy64',{polling:100,timeout:90000});
  check('default OFF no candidate request',!requests.some(u=>u.includes('/canopysource64/fir_b_author_lod1.glb')||u.includes('/forestasset63/fern_02/')));
  const loaded=await page.evaluate(()=>__canopy64.load());report.asset=loaded;
  check('real local authored geometry complete supplier LOD1 loaded without simplification',loaded.status==='loaded'&&loaded.triangles===460176&&loaded.placements.length===51);
  check('load remains OFF until explicit show',!loaded.showing);
  const snap=()=>page.evaluate(()=>{
    const {game:g,trial:t}=__canopy64,{camera:c,scene,renderer:r}=g.__three,d=g.__dragon.instance;
    return {camera:[c.position.toArray(),c.quaternion.toArray(),c.projectionMatrix.toArray()],
      time:g.__setTime(0),dragon:[d.group.position.toArray(),d.group.quaternion.toArray(),{...d.controls}],
      body:Array.from(d.bodyMesh.geometry.attributes.position.array),
      lights:scene.children.filter(o=>o.isLight).map(o=>[o.type,o.position.toArray(),o.color.toArray(),o.intensity]),
      collision:g.__world.collision.triCount,forestCount:g.__world.map.group.getObjectByName('forest').count,
      renderer:[r.outputColorSpace,r.toneMapping,r.getPixelRatio()]};
  });
  async function capture(name){
    const state=await snap();state.body=hash(JSON.stringify(state.body));
    const file=resolve(out,name+'.png');await page.screenshot({path:file});
    const b=readFileSync(file);assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
    report.captures.push({name,file,sha256:hash(b),bytes:b.length,state});save(name);return state;
  }
  for(const view of ['whole','ground','forest']){
    await page.evaluate(v=>{__canopy64.view(v);__canopy64.show(false);},view);
    const a=await capture(view+'-before');
    await page.click('#toggle');const b=await capture(view+'-after');
    check('matched camera time warm dragon lights collision '+view,JSON.stringify(a)===JSON.stringify(b));
  }
  // Ordered inspection route, identical state at each before/after stop.
  for(let i=0;i<4;i++){
    await page.evaluate(i=>{
      const h=__canopy64;
      h.game.__cam([49-i*4,28-i*2,626-i*5],[24,12,586]);h.show(false);
    },i);
    const a=await capture('route-'+i+'-before');
    await page.evaluate(()=>__canopy64.show(true));const b=await capture('route-'+i+'-after');
    check('ordered matched route '+i,JSON.stringify(a)===JSON.stringify(b));
  }
  const lifecycle=await page.evaluate(async()=>{
    const h=__canopy64,t=h.trial,resources=new Set(),counts=[];
    t.group.traverse(o=>{
      if(o.geometry)resources.add(o.geometry);
      for(const m of [o.material].flat().filter(Boolean)){
        resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);
      }
    });
    for(const r of resources){const item={n:0};counts.push(item);r.addEventListener('dispose',()=>item.n++);}
    h.dispose();h.dispose();
    const result={once:counts.every(c=>c.n===1),removed:!t.group.parent,visible:t.group.visible,
      disposals:t.state.disposals};
    await h.load();result.reload=h.trial.state.status==='loaded';
    h.game.__three.renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
    result.context=h.trial.state.status==='disposed';
    await h.load();const pending=h.load();h.dispose();await pending;
    result.cancel=h.trial.state.status==='disposed'&&!h.trial.group.parent;
    return result;
  });
  report.lifecycle=lifecycle;
  check('dispose once removes owned resources and group',lifecycle.once&&lifecycle.removed&&!lifecycle.visible&&lifecycle.disposals===1);
  for(const k of ['reload','context','cancel'])check('lifecycle '+k,lifecycle[k]);
  for(const mode of ['http','decode','timeout']){
    const pending=[];
    const fault=r=>{
      if(r.url().endsWith('/fir_b_author_lod1.glb')){
        if(mode==='timeout'){pending.push(r);return;}
        void r.respond({status:mode==='http'?404:200,body:'invalid'});return;
      }
      if(r.url().includes('/@vite/client'))return void r.respond({status:200,contentType:'application/javascript',
        body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
      void r.continue();
    };
    page.removeAllListeners('request');page.on('request',fault);
    const result=await page.evaluate(()=>__canopy64.load());report[mode]=result;
    for(const r of pending)await r.abort().catch(()=>{});
    check('bounded '+mode+' fallback preserves original',result.status==='fallback'&&!result.showing);
  }
  check('no uncaught browser errors',report.errors.length===0);
  report.pass=true;save('PASS');
}catch(e){report.pass=false;report.failure=e.stack;save('FAIL');process.exitCode=1;}
finally{clearInterval(watch);if(browser){const guard=setTimeout(()=>browser.process()?.kill('SIGTERM'),5000);try{await browser.close();}finally{clearTimeout(guard);}}}
