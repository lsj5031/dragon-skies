import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { get } from 'node:http';
import { launch } from './atrium36-browser.mjs';

assert.equal(process.env.ORIGIN, 'http://127.0.0.1:5288');
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const paths=['src/world/collision.js','src/assettrial/exactpaw45-pose.js',
  'src/assettrial/exactpaw45.js','src/assettrial/exactpaw45.html',
  'src/assettrial/stancefeedback44-pose.js','src/dragon/dragon.js',
  'src/dragon/anatomy.js','src/dragon/flight.js','src/main.js',
  'public/courtyard35/PROVENANCE.json','tools/exactpaw45-natural.mjs'];
const report={status:'RUNNING',runs:[],errors:[],
  sources:Object.fromEntries(paths.map(p=>[p,hash(readFileSync(new URL('../'+p,import.meta.url)))])),
  openNegatives:['strictoutside7max1','membrane','dense244'],
  warning:'Headless SwiftShader only. Opt-in plane support is not default safety or CG acceptance.'};
const browser=await launch();let progress=Date.now();
const save=()=>{progress=Date.now();writeFileSync(resolve(out,'natural.json'),JSON.stringify(report,null,2)+'\n');};
const watchdog=setInterval(()=>{if(Date.now()-progress>480000)browser.process()?.kill('SIGTERM');},10000);
watchdog.unref();
try {
  for(const enabled of [false,true]) {
    const run={enabled,captures:[]};report.runs.push(run);save();
    const page=await browser.newPage();
    await page.setViewport({width:1600,height:900,deviceScaleFactor:1});
    await page.evaluateOnNewDocument(()=>{requestAnimationFrame=()=>0;});
    page.on('pageerror',e=>{report.errors.push(String(e));save();});
    await page.setRequestInterception(true);
    page.on('request',r=>{
      const path=new URL(r.url()).pathname;
      if(path==='/favicon.ico')return void r.respond({status:204});
      if(path==='/@vite/client')return void r.respond({status:200,contentType:'application/javascript',
        body:'export const createHotContext=()=>({on(){},accept(){},dispose(){}});'});
      if(path==='/src/main.js') {
        get(r.url(),{agent:false},response=>{
          let body='';response.setEncoding('utf8');response.on('data',c=>body+=c);
          response.on('end',()=>void r.respond({status:200,contentType:'application/javascript',
            body:body.replace('renderer.compile(scene, camera);','await map.coast.ready;\nrenderer.compile(scene, camera);')
              .replace('collision.lastEnvelope = collision.protectObject(dragon.instance.group, dragon.instance.flight);',
                'collision.lastEnvelope = collision.protectObject(dragon.instance.group, dragon.instance.flight); window.__exactObserve?.();')}));
        }).on('error',()=>void r.abort());return;
      }
      void r.continue();
    });
    await page.goto(process.env.ORIGIN+'/courtyard35/ATTRIBUTION.md');
    await page.evaluate(async()=>{
      const base='/src/world/assets/namaqualand_boulder_02/';
      await Promise.all(['namaqualand_boulder_02_2k.gltf','namaqualand_boulder_02.bin',
        ...['diff','nor_gl','arm'].map(k=>`textures/namaqualand_boulder_02_${k}_2k.jpg`)].map(async p=>{
        const r=await fetch(base+p);if(!r.ok)throw Error(p);await r.arrayBuffer();
        if(p.endsWith('.jpg')){const im=new Image();im.src=base+p;await im.decode();}
      }));
    });
    await page.goto(process.env.ORIGIN+'/src/assettrial/exactpaw45.html?q=high&contact=posed&advance=contact',
      {waitUntil:'domcontentloaded'});
    await page.waitForFunction('window.__exactpaw45Ready',{polling:100,timeout:90000});
    run.initial=await page.evaluate(async enabled=>{
      const d=__dragon.instance,T=__three.THREE;
      if(__exactpaw45.state.enabled)throw Error('Exact support must default off');
      const offIdentity={supportOwn:Object.hasOwn(d,'_supportPose'),enabled:__exactpaw45.state.enabled};
      if(enabled)__exactpaw45.setEnabled(true);
      else {
        const {installStanceFeedback}=await import('/src/assettrial/stancefeedback44-pose.js');
        window.__baselineStance=installStanceFeedback(d,__three.renderer.domElement);
        __baselineStance.setEnabled(true);
      }
      const source=__world.map.group.getObjectByName('courtyard35-sponza');
      const hit=new T.Raycaster(d.flight.position.clone(),new T.Vector3(0,-1,0),0,100)
        .intersectObject(source,true).find(h=>h.face.normal.clone().transformDirection(h.object.matrixWorld).y>.99);
      if(!hit)throw Error('Actual authored floor triangle required');
      const plane=new T.Plane().setFromNormalAndCoplanarPoint(
        hit.face.normal.clone().transformDirection(hit.object.matrixWorld),hit.point);
      window.__exactRows=[];window.__trusted=[];
      addEventListener('keydown',e=>__trusted.push({key:e.key,trusted:e.isTrusted}));
      window.__exactObserve=()=>{
        const feet=[Infinity,Infinity,Infinity,Infinity],v=new T.Vector3();let minimum=Infinity,triangles=0;
        d.group.updateMatrixWorld(true);
        d.group.traverseVisible(o=>{
          if(!o.isMesh)return;
          const p=o.geometry.attributes.position,m=/^(?:leg|toe|footclaw)(\d)/.exec(o.name);
          triangles+=(o.geometry.index?.count??p.count)/3;
          for(let i=0;i<p.count;i++){
            const y=plane.distanceToPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));
            minimum=Math.min(minimum,y);if(m)feet[+m[1]]=Math.min(feet[+m[1]],y);
          }
        });
        const e=__world.collision.lastEnvelope;
        __exactRows.push({time:__setTime(0),root:d.flight.position.toArray(),minimum,feet,triangles,
          rootClearance:__world.collision.nearest(d.flight.position,10),
          perched:d.flight.perched,accepted:e.accepted,recovering:e.recovering,poseRejected:e.poseRejected});
      };
      const lights=[];__three.scene.traverse(o=>{if(o.isLight)lights.push([o.type,o.color.toArray(),o.intensity,o.position.toArray()]);});
      return {offIdentity,root:d.flight.position.toArray(),controls:{...d.controls},lights,
        plane:{normal:plane.normal.toArray(),constant:plane.constant,point:hit.point.toArray(),
          source:hit.object.name,triangle:hit.faceIndex}};
    },enabled);
    for(const [name,n] of [['00-entry',0],['01-approach',1],['02-descent',59],
      ['03-touchdown',180],['04-landing',480],['05-perch',480],['06-takeoff',12],['07-moving-flight',48]]) {
      if(name==='01-approach'||name==='06-takeoff')await page.keyboard.press('e');
      if(n)await page.evaluate(n=>{
        const r=__three.renderer,render=r.render;r.render=()=>{};
        try{__setTime(__setTime(0)+(n-.5)/120);}finally{r.render=render;}
      },n);
      const state=await page.evaluate(()=>{
        __exactObserve();__three.renderer.render(__three.scene,__three.camera);
        const d=__dragon.instance,c=__three.camera;
        return {observation:__exactRows.at(-1),envelope:__world.collision.lastEnvelope,
          controls:{...d.controls},camera:{p:c.position.toArray(),q:c.quaternion.toArray(),fov:c.fov},
          material:{...__characterlook41.state}};
      });
      const path=resolve(out,`${enabled?'candidate':'baseline'}-${name}.png`);
      await page.screenshot({path});const bytes=readFileSync(path);
      assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
      run.captures.push({name,path,state,sha256:hash(bytes)});save();console.log(enabled,name,state.observation.feet);
      if(name==='05-perch') {
        await page.evaluate(()=>__contactvisual42.perchView([9,1.2,5]));
        const path=resolve(out,`${enabled?'candidate':'baseline'}-paw-inspection.png`);
        await page.screenshot({path});run.inspection={path,sha256:hash(readFileSync(path))};
        await page.evaluate(()=>__contactvisual42.restoreView());save();
      }
    }
    run.observations=await page.evaluate(()=>__exactRows);
    run.trusted=await page.evaluate(()=>__trusted);
    const perch=run.captures.find(c=>c.name==='05-perch').state.observation;
    run.contactBand={maximum:.03,feet:perch.feet,passed:perch.feet.every(y=>y>=0&&y<.03)};
    run.strictRoot={threshold:3.39,minimum:Math.min(...run.observations.map(r=>r.rootClearance)),
      status:run.observations.every(r=>r.rootClearance>=3.39)?'PASS':'FAIL'};
    assert(run.observations.every(r=>r.minimum>=0&&r.triangles===79088),'every visible triangle above actual plane');
    assert(perch.perched);assert(!run.captures.at(-1).state.observation.perched);
    assert(run.trusted.filter(e=>e.key==='e'&&e.trusted).length===2);
    assert(run.captures.every(c=>!c.state.material.enabled));
    if(enabled) {
      assert(run.contactBand.passed,'all four natural rendered paws in original 0–30mm band');
      assert(perch.accepted&&!perch.recovering&&!perch.poseRejected,'actual settled accepted pose');
      const departure=run.captures.slice(-2).map(c=>c.state.observation.root);
      assert(Math.hypot(...departure[1].map((v,i)=>v-departure[0][i]))>1,'moving flight, not frozen presentation');
      run.lifecycle=await page.evaluate(async()=>{
        const d=__dragon.instance,api=__exactpaw45,T=__three.THREE;
        const digest=async()=>{
          const rows=[];d.group.traverseVisible(o=>{if(o.isMesh)rows.push([o.name,
            Array.from(o.geometry.attributes.position.array),o.position.toArray(),o.quaternion.toArray()]);});
          return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
            new TextEncoder().encode(JSON.stringify(rows))))).join(',');
        };
        api.setEnabled(false);d.repose(0);const off=await digest();
        api.setEnabled(true);d.repose(0);const takeoff=await digest();
        d.flight.arrive(new T.Vector3(-447,50,400),Math.PI/2);d.repose(0);const arrived=await digest();
        api.setEnabled(false);d.repose(0);const arrivedOff=await digest();api.setEnabled(true);
        const ext=__three.renderer.getContext().getExtension('WEBGL_lose_context');
        if(!ext)throw Error('Actual context-loss extension required');
        const canvas=__three.renderer.domElement;
        await new Promise((resolve,reject)=>{
          const t=setTimeout(()=>reject(Error('context loss timeout')),10000);
          canvas.addEventListener('webglcontextlost',()=>{clearTimeout(t);resolve();},{once:true});ext.loseContext();
        });
        const lost=api.state.enabled;
        await new Promise((resolve,reject)=>{
          const t=setTimeout(()=>reject(Error('context restore timeout')),20000);
          canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(t);resolve();},{once:true});
          setTimeout(()=>ext.restoreContext(),100);
        });
        const restored=api.state.enabled,unavailable=api.state.unavailable;
        const sceneDisposed=__world.map.group.userData.atrium36State.status==='disposed';
        api.dispose();api.dispose();d.repose(0);
        const disposed=await digest();api.setEnabled(true);
        return {exactTakeoff:off===takeoff,exactArrival:arrived===arrivedOff,exactDispose:disposed===arrivedOff,
          lost,restored,unavailable,sceneDisposed,disposed:api.state.disposed,enabled:api.state.enabled};
      });
      assert(run.lifecycle.exactTakeoff&&run.lifecycle.exactArrival&&run.lifecycle.exactDispose);
      assert(!run.lifecycle.lost&&!run.lifecycle.restored&&run.lifecycle.disposed&&!run.lifecycle.enabled);
      assert(run.lifecycle.sceneDisposed&&run.lifecycle.unavailable==='collision registration changed',
        'real removed scene must fail closed, not restore an override onto the original collision index');
    }
    save();await page.close();
  }
  assert.deepEqual(report.runs[0].initial,report.runs[1].initial,'paired actual start state and lights');
  assert(!report.runs[0].contactBand.passed,'retained historical padded-cover contact counterexample');
  assert(report.runs[1].strictRoot.status==='FAIL','original 3.39m gate stays explicitly red');
  assert.equal(report.errors.length,0);
  report.status='SCOPED_CONTACT_PASS_STRICT_ROOT_FAIL';save();
}catch(e){report.status='FAIL';report.error=e.stack;save();throw e;}
finally{clearInterval(watchdog);await browser.close();}
