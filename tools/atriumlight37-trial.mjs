import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { launch, open } from './atrium36-browser.mjs';
const out = resolve(process.argv[2]); mkdirSync(out, { recursive: true });
const hash = b => createHash('sha256').update(b).digest('hex');
const report = { renderer: 'headless SwiftShader, not GPU/FPS or CG acceptance', viewport: [1600,900],
  origin: process.env.ORIGIN, captures: [], errors: [], sources: {} };
for (const p of ['src/main.js','src/assettrial/atrium36.js','src/assettrial/atriumlight37.js',
  'src/assettrial/courtyard35.js','src/dragon/dragon.js','src/world/collision.js','public/courtyard35/PROVENANCE.json'])
  report.sources[p] = hash(readFileSync(new URL('../'+p,import.meta.url)));
const save = stage => { writeFileSync(resolve(out,'lighting-report.json'),JSON.stringify(report,null,2)); console.log(new Date().toISOString(),stage); };
const b = await launch();
try {
  let p;
  const prepare = async () => {
    p = await open(b,'/src/assettrial/atrium36.html?q=high');
    p.on('pageerror', e => report.errors.push(e.message));
    await p.waitForFunction('!!__world.map.group.userData.atrium36Enter',{polling:100,timeout:60000});
    await p.evaluate(() => {
    __pause(true);
    const {renderer,scene}=__three, g=__world.map.group.getObjectByName('courtyard35-sponza');
    if(g.userData.state.status!=='loaded')throw Error('Required actual Sponza: '+JSON.stringify(g.userData.state));
    const objects = []; g.traverse(o=>objects.push(o)); __dragon.instance.group.traverse(o=>objects.push(o));
    const mats = [...new Set(objects.flatMap(o=>[o.material].flat().filter(Boolean)))];
    const snap = () => ({
      renderer:[renderer.render,renderer.toneMapping,renderer.toneMappingExposure,...['enabled','type','autoUpdate','needsUpdate'].map(k=>renderer.shadowMap[k])],
      lights:scene.children.filter(o=>o.isLight).map(o=>[o,o.visible,o.intensity,o.color.getHexString(),o.groundColor?.getHexString(),...o.position.toArray()]),
      flags:objects.map(o=>[o.castShadow,o.receiveShadow]),
      legacy:__world.map.group.getObjectByName('dragonShadow').visible,
    });
    window.__lightTest = {g,objects,mats,snap,before:snap(),materials:mats.map(m=>m.toJSON()),
      geometry:objects.map(o=>o.geometry),render:renderer.render};
    });
  };
  await prepare();
  // Default-camera samples come first, before any diagnostic camera mutation.
  for (const name of [...Array.from({length:6},(_,i)=>'default-'+i),'whole','face','context','shadow',
      ...Array.from({length:7},(_,i)=>'flight-'+i)]) {
    for (const mode of ['before','after']) {
      // Toggle lighting in one paused live scene: no duplicate coast decode or
      // clock reset, and exact pose/camera matching by construction.
      if(mode==='before')await p.evaluate(()=>__lightTest.trial?.dispose());
      else await p.evaluate(async()=>{
        const {createAtriumLighting}=await import('/src/assettrial/atriumlight37.js');
        __lightTest.trial=createAtriumLighting({...__three,courtyard:__lightTest.g,dragon:__dragon.instance.group,map:__world.map});
      });
      const state=await p.evaluate(({name,mode})=>{
        if(mode==='before') {
        if(['whole','face','context','shadow','flight-0','default-0'].includes(name)) {
          __world.map.group.userData.atrium36Enter(); __pause(true); __setTime(0); __key('shift',true);
        } else {
          __pause(false); for(let j=0;j<3;j++)__advanceFrame(.1); __pause(true);
        }
        }
        const {THREE,camera,renderer,scene}=__three,p=__dragon.state.position;
        if(mode==='before'&&!name.startsWith('default-')) {
          camera.fov=45;camera.updateProjectionMatrix();
          if(name==='whole'||name.startsWith('flight-'))__cam([p.x+23,p.y+5,p.z+6],p.toArray());
          if(name==='face')__view('fh3',4.5,35);
          if(name==='context')__cam([-472,p.y+4,400],[-420,p.y+2,400]);
          // Fixed overhead diagnostic inside the actual open sky, not inside
          // the side balcony slab. This does not alter the gameplay camera.
          if(name==='shadow')__cam([p.x-10,p.y+16,p.z],[p.x+5,p.y-10,p.z]);
        }
        camera.updateMatrixWorld(true);
        const box=new THREE.Box3().setFromObject(__dragon.instance.group,true),projected=[];
        for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])
          projected.push(new THREE.Vector3(x,y,z).project(camera).toArray());
        const hits=new THREE.Raycaster(camera.position,p.clone().sub(camera.position).normalize(),0,camera.position.distanceTo(p))
          .intersectObject(__lightTest.g,true).map(h=>({distance:h.distance,name:h.object.name}));
        return {matched:{time:__setTime(0),position:p.toArray(),quaternion:__dragon.instance.group.quaternion.toArray(),
          camera:[camera.position.toArray(),camera.quaternion.toArray(),camera.fov]},
          lights:scene.children.filter(o=>o.isLight).map(l=>({type:l.type,name:l.name,visible:l.visible,color:l.color.getHexString(),
            intensity:l.intensity,ground:l.groundColor?.getHexString(),position:l.position.toArray(),target:l.target?.position.toArray(),
            shadow:l.castShadow?{map:l.shadow.mapSize.toArray(),near:l.shadow.camera.near,far:l.shadow.camera.far,
              bounds:[l.shadow.camera.left,l.shadow.camera.right,l.shadow.camera.top,l.shadow.camera.bottom]}:null})),
          tone:[renderer.toneMapping,renderer.toneMappingExposure],projected,hits,
          fullyFramed:projected.every(v=>Math.abs(v[0])<.95&&Math.abs(v[1])<.95&&v[2]>-1&&v[2]<1),
          collision:__world.collision.triCount,coast:__world.map.coast.state.status,asset:__lightTest.g.userData.state.status,
          shaders:renderer.info.programs.filter(p=>p.diagnostics?.runnable===false).length};
      },{name,mode});
      const path=resolve(out,mode+'-'+name+'.png'); await p.screenshot({path});
      report.captures.push({mode,name,state,path,sha256:hash(readFileSync(path))});save(mode+'-'+name);
      if(mode==='after')assert.deepEqual(state.matched,report.captures.find(c=>c.mode==='before'&&c.name===name).state.matched,name+' same camera and flight');
      assert.equal(state.shaders,0);assert.equal(state.coast,'loaded');assert.equal(state.asset,'loaded');
      if(name==='whole'||name.startsWith('flight-')) {
        assert(state.fullyFramed,name+' original whole-dragon framing');
        assert.equal(state.hits.length,0,name+' original clear camera-to-root sightline');
      }
      if(mode==='after'&&name==='shadow') {
        report.shadowProbe=await p.evaluate(()=>{
          const {renderer,scene,camera,THREE}=__three,gl=renderer.getContext();
          const light=__lightTest.trial.state.light,root=__dragon.state.position;
          const direction=light.position.clone().sub(light.target.position).normalize();
          const floorHit=new THREE.Raycaster(root,new THREE.Vector3(0,-1,0),0,200).intersectObject(__lightTest.g,true)[0];
          const floor=floorHit.point.clone().add(new THREE.Vector3(0,.05,0));
          const solarHits=point=>new THREE.Raycaster(point,direction,0,300).intersectObject(__lightTest.g,true)
            .map(h=>({name:h.object.name,distance:h.distance}));
          const w=renderer.domElement.width,h=renderer.domElement.height;
          const read=()=>{renderer.render(scene,camera);const a=new Uint8Array(w*h*4);
            gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;};
          const full=read(),objects=[];__dragon.instance.group.traverse(o=>{if(o.isMesh)objects.push([o,o.castShadow]);});
          const box=new THREE.Box3().setFromObject(__dragon.instance.group,true),corners=[];
          for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])
            corners.push(new THREE.Vector3(x,y,z).project(camera));
          const bounds=[Math.min(...corners.map(p=>p.x)),Math.max(...corners.map(p=>p.x)),
            Math.min(...corners.map(p=>p.y)),Math.max(...corners.map(p=>p.y))];
          objects.forEach(([o])=>o.castShadow=false);const off=read();
          let changed=0,outsideDragon=0;
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const i=(y*w+x)*4;
            if(Math.max(...[0,1,2].map(k=>Math.abs(full[i+k]-off[i+k])))<=3)continue;
            changed++;const nx=x/w*2-1,ny=y/h*2-1;
            if(nx<bounds[0]||nx>bounds[1]||ny<bounds[2]||ny>bounds[3])outsideDragon++;
          }
          window.__restoreCasters=()=>{objects.forEach(([o,v])=>o.castShadow=v);renderer.render(scene,camera);};
          return {changed,outsideDragon,bounds,width:w,height:h,rootSolarHits:solarHits(root),floorSolarHits:solarHits(floor),
            onlyDelta:'dragon castShadow flags, no pose/camera/light/time change'};
        });
        const probePath=resolve(out,'after-shadow-without-dragon-casters.png');
        await p.screenshot({path:probePath});
        report.shadowProbe.path=probePath;report.shadowProbe.sha256=hash(readFileSync(probePath));
        await p.evaluate(()=>{__restoreCasters();delete window.__restoreCasters;});
        save('dragon-only-shadow-negative');
        assert(report.shadowProbe.outsideDragon>50,'real directional dragon shadow changes actual receivers outside dragon silhouette');
      }
    }
  }
  const flight=report.captures.filter(c=>c.mode==='after'&&c.name.startsWith('flight-'));
  assert(flight.at(-1).state.matched.position[0]-flight[0].state.matched.position[0]>20,'ordered actual flight exceeds 20m');
  report.lifecycle=await p.evaluate(()=>{
    const t=__lightTest,{renderer,scene,camera}=__three;
    const materialUnchanged=JSON.stringify(t.materials)===JSON.stringify(t.mats.map(m=>m.toJSON()));
    const geometryUnchanged=t.objects.every((o,i)=>o.geometry===t.geometry[i]);
    const target=t.trial.state.light.shadow.map;let releases=0;
    target.addEventListener('dispose',()=>releases++);
    const before=t.before;
    const equal=()=>{const after=t.snap();return before.renderer.every((v,i)=>v===after.renderer[i])&&
      JSON.stringify(before.flags)===JSON.stringify(after.flags)&&before.legacy===after.legacy&&
      before.lights.length===after.lights.length&&before.lights.every((l,i)=>l.every((v,j)=>v===after.lights[i][j]));};
    t.g.removeFromParent();t.trial.dispose();t.trial.dispose();
    return {materialUnchanged,geometryUnchanged,restored:equal(),releases,disposals:t.trial.state.disposals,renderIdentity:renderer.render===t.render};
  });
  assert(report.lifecycle.materialUnchanged&&report.lifecycle.geometryUnchanged&&report.lifecycle.restored&&report.lifecycle.renderIdentity);
  assert.equal(report.lifecycle.releases,1);assert.equal(report.lifecycle.disposals,1);
  await p.close();
  const context=await open(b,'/src/assettrial/atrium36.html?q=high&atriumLight=trial');
  await context.waitForFunction('!!__world.map.group.userData.atriumLight37',{polling:100,timeout:60000});
  report.context=await context.evaluate(async()=>{
    const t=__world.map.group.userData.atriumLight37,{renderer}=__three;renderer.render(__three.scene,__three.camera);
    let releases=0;t.state.light.shadow.map.addEventListener('dispose',()=>releases++);
    const ext=renderer.getContext().getExtension('WEBGL_lose_context');
    const lost=new Promise(r=>renderer.domElement.addEventListener('webglcontextlost',r,{once:true}));ext.loseContext();await lost;
    const restored=new Promise(r=>renderer.domElement.addEventListener('webglcontextrestored',r,{once:true}));
    setTimeout(()=>ext.restoreContext(),100);await restored;
    t.dispose();return {status:t.state.status,disposals:t.state.disposals,releases,tone:renderer.toneMapping,shadow:renderer.shadowMap.enabled};
  });
  assert.deepEqual(report.context,{status:'disposed',disposals:1,releases:1,tone:0,shadow:false});
  assert.equal(report.errors.length,0);
  report.status='PASS';save('complete');
}catch(e){report.status='FAIL';report.error=e.stack;save('failed');throw e;}
finally{await b.close();}
