import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {installPlatform} from './fromstart73-platform.mjs';
const root=new URL('../',import.meta.url).pathname,out=resolve(process.argv[2]),receipt={unsupportedPresentation:{},sourceHashes:{}};
mkdirSync(out,{recursive:true});
installPlatform(root,receipt);
const bundled=await build({stdin:{contents:`
import {createMap} from './src/world/map.js';
import {createLandmarks} from './src/world/landmarks.js';
import {createRocks} from './src/world/rocks.js';
import {createCollision} from './src/world/collision.js';
export {Dragon} from './src/dragon/dragon.js';
export function createWorld(){
 const map=createMap({quality:'high'});
 const marks=createLandmarks({heightAt:map.heightAt,quality:'high'});
 const rocks=createRocks({seed:4,avoid:(x,z)=>map.heightAt(x,z)>0});
 const collision=createCollision({sources:[marks.group,rocks.mesh],terrain:map.terrain});
 return {map,marks,rocks,collision};
}
`,resolveDir:root},bundle:true,write:false,format:'esm',platform:'node',packages:'external',logLevel:'silent',
define:{'import.meta.env.DEV':'true','import.meta.hot':'undefined'},
plugins:[{name:'real-local-asset-paths',setup(b){b.onLoad({filter:/\/src\/.*\.js$/},args=>{
 const original=readFileSync(args.path,'utf8');
 receipt.sourceHashes[args.path.slice(root.length)]=createHash('sha256').update(original).digest('hex');
 return {contents:original.replace(/new URL\((['"])(\.[^'"]+)\1,\s*import\.meta\.url\)/g,
  (all,q,p)=>`new URL(${JSON.stringify(pathToFileURL(resolve(dirname(args.path),p)).href)})`),loader:'js'};
});}}]});
const source=bundled.outputFiles[0].text.replace(/from "(three[^"]*)"/g,(all,name)=>`from ${JSON.stringify(import.meta.resolve(name))}`);
writeFileSync(out+'/world-graph.mjs',source);
const {createWorld,Dragon}=await import(pathToFileURL(out+'/world-graph.mjs'));
const {map,marks,rocks,collision}=createWorld();await map.coast.ready;await collision.assetsReady;
assert.equal(map.coast.state.status,'loaded');
const T=await import('three'),site=marks.sites.find(s=>s.id==='scarlet');
const sources=[marks.group,rocks.mesh,map.coast.group,map.terrain],world=[];
let upwardHits=0,worldCount=0;const origin=new T.Vector3(site.x+15.934,site.y+7.8,site.z);
const region=new T.Box3(origin.clone().add(new T.Vector3(-11,-7,-11)),origin.clone().add(new T.Vector3(11,12,11)));
const ray=new T.Ray(origin,new T.Vector3(0,1,0)),hit=new T.Vector3();
for(const group of sources){
 group.updateMatrixWorld(true);
 group.traverse(o=>{if(!o.isMesh)return;assert(!o.isInstancedMesh);
  const p=o.geometry.attributes.position,idx=o.geometry.index;
  for(let i=0;i<(idx?.count??p.count);i+=3){
   const tri=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(i+j):i+j).applyMatrix4(o.matrixWorld));
   const box=new T.Box3().setFromPoints(tri);worldCount++;
   if(ray.intersectTriangle(...tri,false,hit))upwardHits++;
   if(region.intersectsBox(box))world.push({name:o.name,index:i/3,tri:tri.map(v=>v.toArray()),box});
  }
 });
}
assert.equal(worldCount,collision.triCount+map.terrain.geometry.index.count/3);
assert.equal(upwardHits,0,'An unobstructed upward ray witnesses the enclosing box outside bounded solids');
function makeActor(x){
 const d=new Dragon({lod:'near',behaviour:'player',seed:2.1,start:new T.Vector3(site.x+x,site.y+7.8,site.z),ground:map.heightAt});
 d.update(0);d.group.updateMatrixWorld(true);return d;
}
function boundsDistance(a,b){
 return Math.hypot(...['x','y','z'].map(k=>Math.max(0,a.min[k]-b.max[k],b.min[k]-a.max[k])));
}
function solve(d){
 const before=d.flight.position.clone();
 assert.equal(collision.insideAbove(before),false);
 collision.beginStep(d.flight);const body=collision.resolve(d.flight,1/120);
 assert.equal(body,null,'The original3.4m root is clear, not narrowed or bypassed');
 assert.equal(d.flight.position.distanceTo(before),0);
 d.group.position.copy(d.flight.position);d.group.updateMatrixWorld(true);
 const envelope=collision.protectObject(d.group,d.flight);
 assert.equal(envelope.spheres,4816);assert.equal(envelope.maxRadius,.9463208185017072);
 assert(envelope.narrowphase.work<=65536);assert.equal(envelope.narrowphase.budget,65536);
 return {before:before.toArray(),after:d.flight.position.toArray(),envelope};
}
const clears=[];
for(const x of [15.934,15.944,15.964]){
 const d=makeActor(x),box=new T.Box3().setFromObject(d.group);
 assert(region.containsBox(box));
 assert(box.containsPoint(origin),'All clear boxes contain the outside-volume witness');
 let meshes=0,triangles=0;
 d.group.traverseVisible(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
 assert.equal(meshes,70);assert.equal(triangles,79088);
 const outsideRegionBound=Math.min(...['x','y','z'].flatMap(k=>[box.min[k]-region.min[k],region.max[k]-box.max[k]]));
 const clearanceLowerBound=Math.min(...world.map(t=>boundsDistance(box,t.box)),outsideRegionBound);
 // A separating AABB gap bounds distance for EVERY contained triangle, not sampled vertices.
 assert(clearanceLowerBound>=.03,`complete actor box lacks3cm separation: ${clearanceLowerBound}`);
 const observed=solve(d);
 assert.equal(observed.envelope.pushes,0);assert.equal(observed.envelope.displacement,0);
 assert.equal(observed.envelope.recovering,false);assert.equal(observed.envelope.narrowphase.exhausted,false);
 clears.push({x,box:{min:box.min.toArray(),max:box.max.toArray()},clearanceLowerBound,...observed});
}
const {actorTriangles}=await import('./contactretreat76-sweep.mjs');
const {sweptTriangleHit}=await import('./departurecover58-oracle.mjs');
const contactActor=makeActor(15.88),actor=actorTriangles(contactActor.group),hits=[];
assert.equal(actor.length,79088*9);
for(let i=0;i<actor.length;i+=9){
 const tri=[0,3,6].map(j=>Array.from(actor.subarray(i+j,i+j+3)));
 const box=new T.Box3().setFromPoints(tri.map(v=>new T.Vector3(...v)));
 for(const solid of world)if(box.intersectsBox(solid.box)&&sweptTriangleHit(tri,[0,0,0],solid.tri)){
  if(hits.length<8)hits.push({actorTriangle:i/9,worldMesh:solid.name,worldTriangle:solid.index,actor:tri,solid:solid.tri});
 }
}
assert(hits.length>0,'Actual full-rig triangles must penetrate the registered keep, not only cover spheres');
const contact=solve(contactActor);
assert(contact.envelope.pushes>0);assert(contact.envelope.displacement>0);
const report={status:'REGISTERED_WORLD_STATIC_PASS',site,coast:map.coast.state.status,worldTriangles:collision.triCount,
 oracleWorldTriangles:worldCount,localWorldTriangles:world.length,upwardHits,meshes:70,actorTriangles:79088,
 clears,contact:{actualTriangleWitnesses:hits,...contact},sourceHashes:receipt.sourceHashes,unsupported:receipt.unsupportedPresentation,
 limitations:['Static bounded courtyard endpoints, not a traversed natural flight route','Continuous nonlinear full-rig oracle remains open','CPU strict FAILED; strictoutside open; camera244 not rerun']};
writeFileSync(out+'/world-passage.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
