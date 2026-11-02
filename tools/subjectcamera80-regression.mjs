import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {installPlatform} from './fromstart73-platform.mjs';
const repo=new URL('../',import.meta.url).pathname,out=resolve(process.argv[2]);
const mode=process.argv[3]??'candidate',require=createRequire(repo+'package.json');
const sha=b=>createHash('sha256').update(b).digest('hex');
const completion=JSON.parse(readFileSync(out+'/completion.json'));
const result={mode,status:'RUNNING',sourceHashes:{},trace:{steps:0,maxTravel:0,maxRotation:0,maxAttempts:0,boundViolations:0,clearSteps:0},counts:{},unsupportedPresentation:{}};
const save=()=>{
 completion[mode]=result;writeFileSync(out+'/completion.json',JSON.stringify(completion,null,2));
};
save();installPlatform(repo,result);globalThis.__adapterCounts=result.counts;
if(mode==='candidate')location.search+='&subjectCamera=posed';
const {build}=require('esbuild');
try{
 const built=await build({entryPoints:[repo+'src/main.js'],bundle:true,format:'esm',platform:'node',
  packages:'external',write:false,logLevel:'silent',
  define:{'import.meta.env.DEV':'true','import.meta.hot':'undefined'},
  plugins:[{name:'existing-cpu-platform',setup(b){b.onLoad({filter:/\/src\/.*\.js$/},args=>{
   let source=readFileSync(args.path,'utf8');
   if(mode==='baseline'&&args.path===repo+'src/main.js')
    source=execFileSync('git',['-C',repo,'show','0299e1c:src/main.js'],{encoding:'utf8'});
   result.sourceHashes[args.path.slice(repo.length)]=sha(source);
   source=source.replace(/new URL\((['"])(\.[^'"]+)\1,\s*import\.meta\.url\)/g,
    (all,q,p)=>`new URL(${JSON.stringify(pathToFileURL(resolve(dirname(args.path),p)).href)})`);
   if(args.path===repo+'src/main.js'){
    source=source.replace('new THREE.WebGLRenderer(', 'new globalThis.__cpuRenderer(');
    source=source.replace('  updateCamera(dt, dragon);\n}', '  updateCamera(dt, dragon);\n  globalThis.__subject80Observe?.(dt);\n}');
    source+='\nglobalThis.__production80={dragon,map,marks,rocks,collision,camera,scene,getTime:()=>simTime,camRig'+
     (mode==='baseline'?'':',subjectCamera')+'};\n';
   }
   return {contents:source,loader:'js'};
  });}}]});
 const text=built.outputFiles[0].text.replace(/from "(three[^"]*)"/g,(_,name)=>
  'from '+JSON.stringify(pathToFileURL(require.resolve(name).replace(/three\.cjs$/,'three.module.js')).href));
 result.bundleSha256=sha(text);
 console.log(mode,'production bundle ready');
 await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
 console.log(mode,'production boot complete');
 const p=globalThis.__production80,T=window.__three.THREE;
 await p.map.coast.ready;await p.collision.assetsReady;
 console.log(mode,'original assets ready');
 for(const[k,v]of Object.entries(window))if(k.startsWith('__'))globalThis[k]=v;
 globalThis.KeyboardEvent=class extends Event{constructor(type,values){
  super(type);this.key=values.key;this.repeat=false;Object.defineProperty(this,'target',{value:document.body});
 }};
 const renderer=__three.renderer,draw=renderer.render.bind(renderer);
 renderer.render=(s,c)=>{s.updateMatrixWorld(true);c.updateMatrixWorld(true);draw(s,c);};
 let last=null;
 globalThis.__subject80Observe=dt=>{
  const s=p.subjectCamera?.state;
  if(!s||p.camRig.mode!=='cinematic'||!s.steps)return;
  const row={generation:s.generation,p:p.camera.position.clone(),q:p.camera.quaternion.clone()};
  const trace=result.trace;trace.steps++;trace.maxAttempts=Math.max(trace.maxAttempts,s.attempts);
  if(s.complete)trace.clearSteps++;
  if(last?.generation===row.generation){
   const travel=last.p.distanceTo(row.p),rotation=last.q.angleTo(row.q);
   trace.maxTravel=Math.max(trace.maxTravel,travel);trace.maxRotation=Math.max(trace.maxRotation,rotation);
   if(travel>60*dt+1e-6||rotation>Math.PI*dt+1e-6)trace.boundViolations++;
  }
  last=row;
 };
 const original='/Users/liu/Code/wingsoffire-cg-continuity21-20261101/tools/glade-visibility.mjs';
 const {gladeVisibility}=await import(pathToFileURL(original));
 result.originalGateSha256=sha(readFileSync(original));
 __pause(true);__key('h');__setTime(11);console.log(mode,'head prefix complete');
 __teleport(120,70,400,Math.PI);__key('e');console.log(mode,'original arrival complete');
 result.phases=[];
 for(const[name,dt]of[['approach-1',1.5],['approach-2',4],['first-perch',14.5]]){
  const start=performance.now();__setTime(__setTime(0)+dt);
  result.phases.push({name,elapsedMs:performance.now()-start});save();
  console.log(mode,name,result.phases.at(-1).elapsedMs);
 }
 const d=p.dragon.instance,visibility=gladeVisibility(),bounds=new T.Box3().setFromObject(d.group,true);
 const projected=[];
 for(const x of[bounds.min.x,bounds.max.x])for(const y of[bounds.min.y,bounds.max.y])
  for(const z of[bounds.min.z,bounds.max.z])projected.push(new T.Vector3(x,y,z).project(p.camera).toArray());
 let meshes=0,triangles=0,hidden=0;const vertices=[];
 d.group.traverse(o=>{if(o.isMesh&&!o.visible)hidden++;});
 d.group.traverseVisible(o=>{if(!o.isMesh)return;meshes++;const a=o.geometry.attributes.position,v=new T.Vector3();
  triangles+=(o.geometry.index?.count??a.count)/3;
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);vertices.push(v.x,v.y,v.z);}});
 Object.assign(result,{visibility,projected,framed:projected.every(p=>Math.abs(p[0])<=.9&&Math.abs(p[1])<=.9&&p[2]>-1&&p[2]<1),
  actor:{meshes,triangles,hidden,worldVertexSha256:sha(JSON.stringify(vertices))},time:__setTime(0),
  solver:p.subjectCamera?{...p.subjectCamera.state}:null,collisionSha256:sha(readFileSync(repo+'src/world/collision.js'))});
 assert.equal(meshes,70);assert.equal(triangles,79088);assert.equal(hidden,0);
 assert.equal(visibility.visibility.wingSamples,124);assert.equal(visibility.visibility.crownSamples,284);
 assert.equal(result.collisionSha256,'d70e1e1f1acc4a9361fdfee14c5836c8377921f9b031c5182a09b49cc7fba827');
 if(mode==='baseline'||mode==='default'){
  assert.equal(visibility.visibility.wingWorldBlocked,124);assert.equal(visibility.visibility.worldBlocked,284);
  if(mode==='default'){
   assert.equal(p.subjectCamera,null,'failed candidate remains opt-in');
   assert.equal(result.actor.worldVertexSha256,completion.baseline.actor.worldVertexSha256);
   assert.deepEqual(visibility.camera,completion.baseline.visibility.camera,'exact accepted default camera');
  }
  result.status=mode==='default'?'DEFAULT_OFF_EXACT_PARITY_PASS':'EXPECTED_ORIGINAL_VISIBILITY_FAIL';
 }else{
  const baseline=completion.baseline;assert(baseline);
  assert.equal(result.actor.worldVertexSha256,baseline.actor.worldVertexSha256,'unchanged complete posed actor');
  assert.deepEqual(visibility.position,baseline.visibility.position,'unchanged actual root');
  assert.equal(result.time,baseline.time);
  assert.equal(visibility.visibility.wingWorldBlocked,0);assert.equal(visibility.visibility.worldBlocked,0);
  assert(result.framed,'original complete framing');
  assert.equal(result.trace.boundViolations,0,'bounded temporal camera motion');
  assert(result.trace.maxAttempts<=25,'bounded preferred plus24-candidate search');
  assert.equal(result.solver.checked,408,'all original endpoints checked for the final clear view');
  result.status='FIRST_PERCH_ORIGINAL_GATE_PASS_CPU_ONLY';
 }
 save();console.log(JSON.stringify({status:result.status,visibility:visibility.visibility,framed:result.framed,
  camera:visibility.camera.position,trace:result.trace,solver:result.solver}));
}catch(e){result.status='FAIL';result.error=e.stack;save();console.error(e.stack);process.exitCode=1;}
