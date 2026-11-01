import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {launch,open} from './atrium36-browser.mjs';
const dir=resolve(process.argv[2]),pose=JSON.parse(readFileSync(resolve(dir,'00-entry-pose.json')));
const browser=await launch(),timer=setTimeout(()=>browser.process()?.kill('SIGTERM'),180000);timer.unref();
try{
 const page=await open(browser,'/?q=high');
 const result=await page.evaluate(pose=>{
  const T=__three.THREE,box=new T.Box3(),v=new T.Vector3();
  let actorTriangles=0;
  for(const mesh of pose.meshes){
   actorTriangles+=(mesh.index?.length??mesh.position.length/3)/3;
   const matrix=new T.Matrix4().fromArray(mesh.matrix);
   for(let i=0;i<mesh.position.length;i+=3)box.expandByPoint(v.fromArray(mesh.position,i).applyMatrix4(matrix));
  }
  const terrain=__world.map.terrain;terrain.updateWorldMatrix(true,false);
  const p=terrain.geometry.attributes.position,idx=terrain.geometry.index;
  const relevant=[];let total=0,minimum=Infinity,maximum=-Infinity;
  for(let i=0;i<(idx?.count??p.count);i+=3){
   total++;const vs=[0,1,2].map(k=>v.fromBufferAttribute(p,idx?idx.getX(i+k):i+k).applyMatrix4(terrain.matrixWorld).clone());
   if(Math.max(...vs.map(p=>p.x))<box.min.x||Math.min(...vs.map(p=>p.x))>box.max.x||
      Math.max(...vs.map(p=>p.z))<box.min.z||Math.min(...vs.map(p=>p.z))>box.max.z)continue;
   minimum=Math.min(minimum,...vs.map(p=>p.y));maximum=Math.max(maximum,...vs.map(p=>p.y));
   relevant.push({triangle:i/3,vertices:vs.map(p=>p.toArray())});
  }
  const ray=new T.Raycaster(new T.Vector3(0,1000,3),new T.Vector3(0,-1,0));
  const hit=ray.intersectObject(terrain,false)[0];
  return {actorTriangles,actorMeshes:pose.meshes.length,actorBounds:{min:box.min.toArray(),max:box.max.toArray()},
   requestedOriginalStart:[0,28,3],terrainTrianglesInspected:total,relevant,terrainMinimum:minimum,terrainMaximum:maximum,
   exactRootTerrainHit:hit?{point:hit.point.toArray(),triangle:hit.faceIndex}:null,
   wholeActorBelowLocalTerrain:box.max.y<minimum,
   disposition:'Exact original finite support is buried below the retained actual terrain. Do not teleport, lower terrain, or claim translated evidence is an exact original natural landing. Fixture-only pose feasibility is not an all-pose impossibility proof.'};
 },pose);
 result.savedPoseSHA256=createHash('sha256').update(readFileSync(resolve(dir,'00-entry-pose.json'))).digest('hex');
 writeFileSync(resolve(dir,'terrain-obstruction.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({...result,relevant:result.relevant.length}));
}finally{clearTimeout(timer);await browser.close();}
