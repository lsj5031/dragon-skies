import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch,open} from './atrium36-browser.mjs';
const input=resolve(process.argv[2]),out=resolve(process.argv[3]);mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const browser=await launch();
const timer=setTimeout(()=>browser.process()?.kill('SIGTERM'),480000);timer.unref();
const report={captures:[],input};
try{
 const page=await open(browser,'/?q=high');
 for(const name of ['ascending-x-finite-edge','descending-z-finite-edge']){
  const path=resolve(input,name+'-pose.json'),bytes=readFileSync(path),snapshot=JSON.parse(bytes);
  const state=await page.evaluate(async snapshot=>{
   const T=__three.THREE;
   const {Dragon}=await import('/src/dragon/dragon.js');
   const {rectangle,meshFor,witness}=await import('/tools/contactaccept48-witness.mjs');
   // Dedicated diagnostic scene, not a replacement gameplay route or CG view.
   const scene=new T.Scene();scene.background=new T.Color('#8394aa');
   scene.add(new T.HemisphereLight(0xffffff,0x554433,3));
   const sun=new T.DirectionalLight(0xffe4bc,4);sun.position.set(10,30,8);scene.add(sun);
   const dragon=new Dragon({lod:'near'});dragon.repose(0);
   const meshes=[];dragon.group.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});
   if(meshes.length!==snapshot.meshes.length)throw Error('complete pose mesh mismatch');
   for(let i=0;i<meshes.length;i++){
    const o=meshes[i],r=snapshot.meshes[i];
    if(o.name!==r.name||o.geometry.attributes.position.array.length!==r.position.length)throw Error('mesh identity mismatch');
    o.geometry.attributes.position.array.set(r.position);o.geometry.attributes.position.needsUpdate=true;
    o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();
    o.position.fromArray(r.p);o.quaternion.fromArray(r.q);o.scale.fromArray(r.s);
   }
   dragon.group.position.fromArray(snapshot.group.p);dragon.group.quaternion.fromArray(snapshot.group.q);dragon.group.scale.fromArray(snapshot.group.s);
   if(snapshot.objects){
    const objects=[];dragon.group.traverse(o=>objects.push(o));
    if(objects.length!==snapshot.objects.length)throw Error('hierarchy mismatch');
    for(let i=0;i<objects.length;i++){
     const o=objects[i],s=snapshot.objects[i];
     if(o.name!==s.name||o.type!==s.type)throw Error('hierarchy identity mismatch');
     o.position.fromArray(s.p);o.quaternion.fromArray(s.q);o.scale.fromArray(s.s);o.visible=s.visible;
    }
   }
   scene.add(dragon.group);
   // Restore serialized bases exactly; normalizing them a second time changes
   // last-bit distances and is not exact replay of the saved oracle input.
   const surfaces=snapshot.surfaces.map(s=>({...s,center:new T.Vector3(...s.center),
    u:new T.Vector3(...s.u),v:new T.Vector3(...s.v),normal:new T.Vector3(...s.normal)}));
   for(const [i,s]of surfaces.entries()){
    const mesh=meshFor(s);mesh.material=new T.MeshStandardMaterial({color:i?'#b96a44':'#798371',roughness:1,side:T.DoubleSide});
    scene.add(mesh);scene.add(new T.BoxHelper(mesh,0x333333));
   }
   const physical=witness(dragon.group,surfaces);
   const camera=new T.PerspectiveCamera(42,1600/900,.1,300);
   const target=dragon.group.position.clone();target.y=22;
   camera.position.copy(target).add(new T.Vector3(15,10,18));camera.lookAt(target);
   __three.renderer.render(scene,camera);
   return {physical,camera:{p:camera.position.toArray(),q:camera.quaternion.toArray(),fov:camera.fov},
    scene:'independent diagnostic scene, complete source Dragon with exact saved posed buffers; no hidden meshes'};
  },snapshot);
  assert.equal(state.physical.triangles,79088);assert.equal(state.physical.hidden,0);
  assert.equal(state.physical.minimum,snapshot.witness.minimum,'replayed physical pose exact');
  if(snapshot.objects)assert.deepEqual(state.physical,snapshot.witness,'complete physical witness replay');
  const png=resolve(out,name+'.png');await page.screenshot({path:png});
  report.captures.push({name,path:png,sha256:hash(readFileSync(png)),snapshotSHA256:hash(bytes),state});
  writeFileSync(resolve(out,'captures.json'),JSON.stringify(report,null,2));
 }
}finally{clearTimeout(timer);await browser.close();}
