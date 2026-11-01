import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {launch,open} from './atrium36-browser.mjs';
process.env.ORIGIN='http://127.0.0.1:5315';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const report={captures:[],checks:[],errors:[],sources:{},viewport:[1600,900],
  renderer:'Headless Chrome / SwiftShader; no GPU/FPS evidence'};
for(const file of ['src/main.js','src/assettrial/shorematerial56.js','src/assettrial/sandcandidate57.js',
  'src/assettrial/coastfamily55.js','src/world/map.js','src/world/collision.js',
  'src/dragon/flight.js','src/dragon/anatomy.js','tools/sandcandidate57-trial.mjs'])
  report.sources[file]=hash(readFileSync(new URL('../'+file,import.meta.url)));
const browser=await launch();let last=Date.now();const start=last;
const save=stage=>{last=Date.now();writeFileSync(resolve(out,'evidence.json'),JSON.stringify(report,null,2));console.log(stage);};
const watch=setInterval(()=>{if(Date.now()-last>480000||Date.now()-start>1200000)void browser.close();},1000);
try{
  const preflight=await open(browser,'/?q=high');
  report.defaultExcluded=await preflight.evaluate(()=>!window.__sandCandidate57&&
    !performance.getEntriesByType('resource').some(r=>r.name.includes('/sandcandidate57/')));
  assert(report.defaultExcluded);await preflight.close();save('default-exclusion');
  const page=await open(browser,'/?q=high&sceneAsset=sandcandidate57');
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.waitForFunction('!!window.__sandCandidate57',{timeout:90000,polling:100});
  report.loaded=await page.evaluate(()=>__sandCandidate57.ready);
  assert.equal(report.loaded.status,'loaded',JSON.stringify(report.loaded));save('loaded');
  const stable=()=>page.evaluate(async()=>{
    const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
      new Uint8Array(a.buffer,a.byteOffset,a.byteLength)))).map(v=>v.toString(16).padStart(2,'0')).join('');
    const {map,collision}=__world,t=__sandCandidate57.coast,forest=map.group.getObjectByName('forest');
    const geometry=async g=>Object.fromEntries(await Promise.all(
      [...Object.entries(g.attributes),['index',g.index]].map(async([k,a])=>[k,await sha(a.array)])));
    const sources=[];
    for(const source of [t.warm.group,map.coast.group]){
      let mesh;source.traverse(o=>{if(o.isMesh)mesh=o;});
      sources.push(await geometry(mesh.geometry));
    }
    return {terrain:await geometry(map.terrain.geometry),forest:{
      matrix:await sha(forest.instanceMatrix.array),color:await sha(forest.instanceColor.array),
      count:forest.count,visible:forest.visible},sources,triangles:collision.triCount,
      placements:t.state.placements,coastVisible:t.group.visible,warmVisible:t.warm.group.visible};
  });
  report.before=await stable();
  await page.evaluate(async()=>{
    __sandCandidate57.sand.show(false);
    const {createSandMaterial56}=await import('/src/assettrial/shorematerial56.js');
    window.__rejectedSand56=createSandMaterial56(__world.map.terrain,__three.renderer);
    await __rejectedSand56.ready;
    if(__rejectedSand56.state.status!=='loaded')throw Error('Rejected source load required');
    __rejectedSand56.show(false);
  });
  await page.evaluate(()=>{
    __pause(true);__world.input.reset({holdCourse:true});__world.actions.reset();
    __dragon.instance.flight.arrive(new __three.THREE.Vector3(-380,__ground(-380,460)+12,465),Math.PI);
    __teleport(-380,__ground(-380,460)+12,465,Math.PI);__view('threeBack',21,40,true);
  });
  async function pair(name,position,look){
    if(position)await page.evaluate(([p,l])=>__cam(p,l),[position,look]);
    const states=[];
    for(const enabled of ['before','rejected','after']){
      const state=await page.evaluate(enabled=>{
        __sandCandidate57.sand.show(false);__rejectedSand56.show(false);
        if(enabled==='rejected')__rejectedSand56.show(true);
        if(enabled==='after')__sandCandidate57.sand.show(true);__cam();
        const d=__dragon.instance,c=__three.camera;
        return {time:__setTime(0),root:d.group.position.toArray(),quaternion:d.group.quaternion.toArray(),
          body:Array.from(d.bodyMesh.geometry.attributes.position.array),controls:{...d.controls},
          camera:[c.position.toArray(),c.quaternion.toArray(),c.fov],
          triangles:__world.collision.triCount};
      },enabled);
      state.body=hash(JSON.stringify(state.body));states.push(state);
      const file=resolve(out,`${name}-${enabled}.png`);
      await page.screenshot({path:file});
      report.captures.push({name:`${name}-${enabled}`,file,
        sha256:hash(readFileSync(file)),state});save(name+'-'+enabled);
    }
    assert.deepEqual(states[0],states[1]);assert.deepEqual(states[0],states[2]);report.checks.push('same camera/pose/time/collision '+name);
  }
  await pair('whole',[-358,28,474],[-387,16,458]);
  await pair('coast',[-350,47,503],[-400,8,448]);
  await pair('ground',[-387,15,491],[-401,8,454]);
  report.after=await stable();assert.deepEqual(report.before,report.after);
  report.checks.push('full terrain/source arrays, forest, placements and render/collision arrangement unchanged');
  report.material=await page.evaluate(()=>{
    const terrain=__world.map.terrain,t=__sandCandidate57.sand,active=terrain.material;
    const uniforms=active.userData.sand56,channels=Object.entries(uniforms).map(([name,u])=>({
      name,width:u.value.image.width,height:u.value.image.height,colorSpace:u.value.colorSpace,
      repeat:[u.value.wrapS,u.value.wrapT]}));
    const before=Object.getOwnPropertyDescriptors(__world.collision);
    t.show(false);const original=terrain.material;t.show(true);
    return {channels,reversible:terrain.material===active&&original!==active,
      collisionExact:Object.entries(before).every(([k,d])=>{
        const n=Object.getOwnPropertyDescriptor(__world.collision,k);
        return n.value===d.value&&n.get===d.get&&n.set===d.set;
      }),glError:__three.renderer.getContext().getError()};
  });
  assert(report.material.reversible&&report.material.collisionExact);
  assert(report.material.channels.every(c=>c.width===1024&&c.height===1024));
  assert.equal(report.material.glError,0);report.checks.push('actual native three-channel material and exact reversible binding');
  // Identical inherited landing negative, not a planted-hero adjustment.
  await page.evaluate(()=>{
    __dragon.instance.flight.arrive(new __three.THREE.Vector3(-380,__ground(-380,460)+12,485),Math.PI);
    __teleport(-380,__ground(-380,460)+12,485,Math.PI);__action('land');
  });
  for(let i=0;i<48;i++){
    const perched=await page.evaluate(()=>{__setTime(__setTime(0)+.25);__pause(true);
      return __dragon.instance.flight.perched;});
    save('landing-step-'+i);if(perched&&i>8)break;
  }
  for(let i=0;i<8;i++)await page.evaluate(()=>__setTime(__setTime(0)+.25));
  await page.evaluate(()=>__view('side2',14,40,true));await pair('landing-negative');
  report.feet=await page.evaluate(()=>{
    const T=__three.THREE,d=__dragon.instance,feet=[null,null,null,null];
    d.group.updateMatrixWorld(true);
    d.group.traverseVisible(o=>{
      const m=/^(?:toe|footclaw)(\d)/.exec(o.name);if(!m||!o.isMesh)return;
      const a=o.geometry.attributes.position;
      for(let i=0;i<a.count;i++){
        const p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld),j=+m[1];
        if(!feet[j]||p.y<feet[j][1])feet[j]=p.toArray();
      }
    });
    return feet.map(point=>{
      const p=new T.Vector3().fromArray(point),ray=new T.Raycaster(p.clone().add(new T.Vector3(0,2,0)),
        new T.Vector3(0,-1,0),0,12);
      const hit=ray.intersectObjects([__world.map.terrain,__sandCandidate57.coast.group],true)[0];
      return {point,gap:hit?p.y-hit.point.y:null};
    });
  });
  report.contact={maximumMeters:.03,passed:report.feet.every(f=>f.gap!==null&&f.gap>=0&&f.gap<.03),
    status:'OPEN; no hero/flight/collision edits'};
  assert.deepEqual(report.errors,[]);report.status='PASS';save('complete');
}catch(e){report.status='FAIL';report.error=e.stack;save('failed');throw e;}
finally{clearInterval(watch);await browser.close();}
