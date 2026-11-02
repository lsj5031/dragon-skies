import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
let source=readFileSync(new URL('../src/world/subject-camera.js',import.meta.url),'utf8');
if(process.argv[2]==='under-reserve')source=source.replace('+ points.length + 1 > state.queryLimit','+ 1 > state.queryLimit');
if(process.argv[2]==='over-reserve')source=source.replace('2 * (points.length + 1) > state.queryLimit','4 * (points.length + 1) > state.queryLimit');
source=source.replace("'three'",JSON.stringify(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href))
 .replace("'./scene-ray-index.js'",JSON.stringify(new URL('../src/world/scene-ray-index.js',import.meta.url).href));
const {createSubjectCamera}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const group=new T.Group(),target=new T.Vector3(),dt=1/120;
for(const[name,count]of[['membrane-budget',124*23],['crest',284*20]]){
 const a=new Float32Array(count*3);for(let i=0;i<count;i++)a.set([-1,0,0],i*3);
 if(name==='crest')a.set([0,0,0],(count-20)*3);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(a,3));
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial());mesh.name=name;group.add(mesh);
}
const walls=[[.26,2,.17,4,0],[.04,.5,3,6,0],[.12,.5,3.03,6,1.72]].map(([w,h,x,z,y])=>{
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({side:T.DoubleSide}));
 mesh.position.set(x,y,z);mesh.updateMatrixWorld(true);return mesh;
});
const camera=new T.PerspectiveCamera(35,16/9,.5,12000);camera.position.set(0,0,8);camera.lookAt(target);
const owner=createSubjectCamera({camera,sources:walls}),bounds=new T.Box3().setFromObject(group,true);
try{
 assert(owner.update({group,bounds,target,dt}).complete);
 camera.position.set(4,0,8);camera.lookAt(target);
 const state=owner.update({group,bounds,target,dt});
 assert(state.complete);assert.equal(state.checked,408);assert(state.queries<=2048);
 assert(state.deferred,'late blocked endpoint consumes the goal reservation');
 assert(state.attempts>=3,'do not starve a clear alternative by reserving optional fallback work');
 assert.equal(state.held,'preserve-visibility');assert(state.clearPath);
 assert(state.pending,'a feasible intermediate view does not replace the fitted destination');
 assert(camera.position.distanceTo(new T.Vector3(0,0,8))<=60*dt+1e-6);
 console.log(JSON.stringify({status:'PASS',queries:state.queries,deferred:state.deferred,checked:state.checked}));
}catch(error){
 console.error(String(error.stack??error).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,'<subject-camera>'));
 process.exitCode=1;
}finally{
 owner.dispose();assert.equal(owner.state.index.geometries,0);
 for(const mesh of[...group.children,...walls]){mesh.geometry.dispose();mesh.material.dispose();}
}
