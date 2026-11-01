import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {launch,open} from './atrium36-browser.mjs';
process.env.ORIGIN='http://127.0.0.1:5323';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const report={captures:[],checks:[],errors:[],sources:{},viewport:[1600,900],
  renderer:'Headless Chrome / SwiftShader; no GPU/FPS evidence'};
for(const file of ['src/main.js','src/assettrial/shoreground58.js','src/assettrial/coastfamily55.js',
  'src/world/map.js','src/world/collision.js','src/dragon/flight.js','src/dragon/anatomy.js',
  'src/world/coastal-boulders.js','src/assettrial/shorecoherence60.js',
  'src/assettrial/shorematerial56.js','tools/shorecoherence60-trial.mjs'])
  report.sources[file]=hash(readFileSync(new URL('../'+file,import.meta.url)));
const browser=await launch();let last=Date.now();const start=last;
const save=stage=>{last=Date.now();writeFileSync(resolve(out,'evidence.json'),JSON.stringify(report,null,2));console.log(stage);};
const watch=setInterval(()=>{if(Date.now()-last>480000||Date.now()-start>1200000)void browser.close();},1000);
try{
  const preflight=await open(browser,'/?q=high');
  report.defaultExcluded=await preflight.evaluate(()=>!window.__shoreGround58&&
    !performance.getEntriesByType('resource').some(r=>r.name.includes('/shoreground58/')));
  assert(report.defaultExcluded);await preflight.close();save('default-exclusion');
  const page=await open(browser,'/?q=high&sceneAsset=shoreground58');
  page.on('pageerror',e=>report.errors.push(e.message));
  await page.waitForFunction('!!window.__shoreGround58',{timeout:90000,polling:100});
  report.loaded=await page.evaluate(()=>__shoreGround58.ready);
  assert.equal(report.loaded.status,'loaded',JSON.stringify(report.loaded));
  assert.equal(report.loaded.seating.rimVertices,2487);assert(report.loaded.seating.maximumRimGap<=-.119999);save('loaded');
  const stable=()=>page.evaluate(async()=>{
    const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
      new Uint8Array(a.buffer,a.byteOffset,a.byteLength)))).map(v=>v.toString(16).padStart(2,'0')).join('');
    const {map}=__world,t=__shoreGround58,forest=map.group.getObjectByName('forest');
    const geometry=async g=>Object.fromEntries(await Promise.all(
      [...Object.entries(g.attributes),['index',g.index]].map(async([k,a])=>[k,await sha(a.array)])));
    const sources=[];
    for(const source of [t.group,t.coast.warm.group,map.coast.group]){
      let mesh;source.traverse(o=>{if(o.isMesh)mesh=o;});sources.push(await geometry(mesh.geometry));
    }
    return {terrain:await geometry(map.terrain.geometry),forest:{
      matrix:await sha(forest.instanceMatrix.array),color:await sha(forest.instanceColor.array),
      count:forest.count,visible:forest.visible},sources,placements:t.coast.state.placements};
  });
  report.before=await stable();
  await page.evaluate(()=>{
    __pause(true);__world.input.reset({holdCourse:true});__world.actions.reset();
    __dragon.instance.flight.arrive(new __three.THREE.Vector3(-380,__ground(-380,460)+12,465),Math.PI);
    __teleport(-380,__ground(-380,460)+12,465,Math.PI);__view('threeBack',21,40,true);
  });
  for(const [name,position,look] of [
    ['whole',[-358,28,474],[-387,16,458]],['coast',[-350,47,503],[-400,8,448]],
    ['ground',[-387,15,491],[-401,8,454]]]){
    await page.evaluate(([p,l])=>__cam(p,l),[position,look]);
    const states=[];
    for(const enabled of [false,true]){
      const state=await page.evaluate(enabled=>{
        __shoreGround58.show(enabled);__cam();
        const d=__dragon.instance,c=__three.camera,light=__three.scene.children.find(o=>o.name==='atriumlight37-sun');
        return {time:__setTime(0),root:d.group.position.toArray(),quaternion:d.group.quaternion.toArray(),
          body:Array.from(d.bodyMesh.geometry.attributes.position.array),controls:{...d.controls},
          camera:[c.position.toArray(),c.quaternion.toArray(),c.fov],
          light:{position:light.position.toArray(),color:light.color.toArray(),intensity:light.intensity},
          triangles:__world.collision.triCount};
      },enabled);
      state.body=hash(JSON.stringify(state.body));
      const file=resolve(out,`${name}-${enabled?'after':'before'}.png`);
      await page.screenshot({path:file});
      report.captures.push({name:`${name}-${enabled?'after':'before'}`,file,sha256:hash(readFileSync(file)),state});
      states.push(state);save(name+'-'+enabled);
    }
    assert.equal(states[1].triangles-states[0].triangles,1096652);
    const comparable=s=>({...s,triangles:0});
    assert.deepEqual(comparable(states[0]),comparable(states[1]));
    report.checks.push('same camera/pose/light/time and exact added triangles '+name);
  }
  report.after=await stable();assert.deepEqual(report.before,report.after);
  report.checks.push('native full source arrays, terrain, forest and placements unchanged');
  report.surface=await page.evaluate(()=>{
    const t=__shoreGround58,T=__three.THREE,{collision}=__world;
    t.show(true);t.group.updateWorldMatrix(true,true);
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
    let hit;
    for(let x=-413;x<=-381&&!hit;x+=2)for(let z=443;z<=467&&!hit;z+=2){
      ray.ray.origin.set(x,100,z);
      const candidate=ray.intersectObject(t.group,true)[0];
      if(candidate&&candidate.point.y>__world.map.heightAt(x,z)+.01&&
        Math.abs(collision.contactHeight(x,z,candidate.point.y+.001)-candidate.point.y)<1e-5)hit=candidate;
    }
    if(!hit)throw Error('Actual exposed registered scan ray hit required');
    const p=hit.point;
    const registeredHeight=collision.contactHeight(p.x,p.z,p.y+.001);
    return {point:p.toArray(),registeredHeight,registered:Math.abs(registeredHeight-p.y)<1e-5,
      glError:__three.renderer.getContext().getError()};
  });
  assert(report.surface.registered);assert.equal(report.surface.glError,0);
  report.entry=await page.evaluate(()=>{
    const before=__world.collision.triCount;
    document.querySelector('[data-warmcoast53]').click();__pause(true);
    return {before,after:__world.collision.triCount,visible:__shoreGround58.group.visible};
  });
  assert.equal(report.entry.before,report.entry.after);assert(report.entry.visible);
  report.checks.push('real inherited entry button preserves rendered scan collision');
  assert.deepEqual(report.errors,[]);report.status='PASS';save('complete');
}catch(e){report.status='FAIL';report.error=e.stack;save('failed');throw e;}
finally{clearInterval(watch);await browser.close();}
