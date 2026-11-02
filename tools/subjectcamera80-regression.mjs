import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {installPlatform} from './fromstart73-platform.mjs';
import {withRawRayBounds} from './raw-ray-bounds83.mjs';
const repo=new URL('../',import.meta.url).pathname,out=resolve(process.argv[2]);
const mode=process.argv[3]??'candidate',require=createRequire(repo+'package.json');
const captureTime=Number(process.argv[5]??33.67499999999873);
const prefixCapture=mode==='capture'&&captureTime<31.02499999999888;
const replayDeadline=Date.now()+690000;
const sha=b=>createHash('sha256').update(b).digest('hex');
const completion=JSON.parse(readFileSync(out+'/completion.json'));
const result={mode,status:'RUNNING',sourceHashes:{},trace:{steps:0,maxTravel:0,maxRotation:0,maxAttempts:0,boundViolations:0,clearSteps:0},counts:{},unsupportedPresentation:{}};
let ownedSolver=null;
const motion=[];
const save=()=>{
 const latest=JSON.parse(readFileSync(out+'/completion.json'));
 latest.baseline??=completion.baseline;latest[mode]=result;
 writeFileSync(out+'/completion.json',JSON.stringify(latest,null,2));
};
save();installPlatform(repo,result);globalThis.__adapterCounts=result.counts;
if(['candidate','veto','dense','capture'].includes(mode))location.search+='&subjectCamera=posed';
const {build}=require('esbuild');
try{
 const built=await build({entryPoints:[repo+'src/main.js'],bundle:true,format:'esm',platform:'node',
  packages:'external',write:false,logLevel:'silent',
  define:{'import.meta.env.DEV':'true','import.meta.hot':'undefined'},
  plugins:[{name:'existing-cpu-platform',setup(b){b.onLoad({filter:/\/src\/.*\.js$/},args=>{
   let source=readFileSync(args.path,'utf8');
   if(mode==='baseline'&&args.path===repo+'src/main.js')
    source=execFileSync('git',['-C',repo,'show','0299e1c:src/main.js'],{encoding:'utf8'});
   if(mode==='veto'&&args.path===repo+'src/world/subject-camera.js'){
    source=execFileSync('git',['-C',repo,'show','cfa482d:src/world/subject-camera.js'],{encoding:'utf8'});
    source=source.replace('    const next = destination.clone()', '    state.plan = { destination: destination.toArray(), quaternion: view.quaternion.toArray() };\n    const next = destination.clone()');
    source=source.replace('    if (!framed() || !pathClear(next)', '    state.veto = { framing: !framed(), path: !pathClear(next), rotation: !!previous && rotation > Math.PI * Math.max(0, dt) + 1e-6, start: start.toArray(), next: next.toArray() };\n    if (!framed() || !pathClear(next)');
   }
   if(mode==='capture'&&process.argv[4]==='target-mutant'&&args.path===repo+'src/world/subject-camera.js')
    source=source.replace('view.lookAt(center);','view.lookAt(target);');
   result.sourceHashes[args.path.slice(repo.length)]=sha(source);
   if(mode==='capture'&&args.path===repo+'src/world/subject-camera.js')
    source=source.replace('    index.sync();',
     '    globalThis.__capture88Before?.({camera,group,bounds,target,dt,roll,previous,goal,generation,searchOffset,state});\n    index.sync();');
   if(process.argv[4]==='prefix-diagnose'&&args.path===repo+'src/world/subject-camera.js')
    source=source.replace('    state.index = { ...index.stats };',
     '    state.index = { ...index.stats };\n    globalThis.__prefix86Inspect?.({state,start,startQuaternion,view,points,corners,target,destination});');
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
 ownedSolver=p.subjectCamera;
 if(mode==='capture'){
  globalThis.__capture88Before=data=>{
   const previousCapture=captureTime-1/120;
   if(Math.abs(p.getTime()-captureTime)>1e-7&&Math.abs(p.getTime()-previousCapture)>1e-7)return;
   data.group.updateMatrixWorld(true);
   const geometries=[],geometryIds=new Map(),objects=[],samples=[];
   data.group.traverseVisible(o=>{
    const stride=o.name.startsWith('membrane')?23:o.name==='horns'||o.name==='crest'?20:0;
    if(!o.isMesh||!stride)return;
    const a=o.geometry.attributes.position,points=[];
    for(let i=0;i<a.count;i+=stride)points.push(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).toArray());
    samples.push({name:o.name,count:a.count,stride,points});
   });
   for(const root of[p.map.group,p.marks.group,p.rocks.mesh]){
    root.updateWorldMatrix(true,true);
    root.traverse(o=>{
     if(!o.isMesh)return;const g=o.geometry;
     if(!geometryIds.has(g)){
      geometryIds.set(g,geometries.length);
      const a=g.attributes.position,position=[];
      for(let i=0;i<a.count;i++)position.push(a.getX(i),a.getY(i),a.getZ(i));
      geometries.push({position,index:g.index?Array.from(g.index.array):null,groups:g.groups,
       drawRange:{start:g.drawRange.start,count:Number.isFinite(g.drawRange.count)?g.drawRange.count:null}});
     }
     objects.push({name:o.name,geometry:geometryIds.get(g),matrix:o.matrixWorld.toArray(),
      instances:o.isInstancedMesh?Array.from(o.instanceMatrix.array):null,count:o.isInstancedMesh?o.count:null,
      sides:Array.isArray(o.material)?o.material.map(m=>m?.side??null):o.material.side,
      layers:o.layers.mask});
    });
   }
   const camera={position:data.camera.position.toArray(),quaternion:data.camera.quaternion.toArray(),
    up:data.camera.up.toArray(),fov:data.camera.fov,aspect:data.camera.aspect,near:data.camera.near,far:data.camera.far};
   const captureName=prefixCapture?
    (Math.abs(p.getTime()-captureTime)<1e-7?'capture-at':'capture-before'):
    Math.abs(captureTime-33.67499999999873)<1e-7?'row76-state':
     Math.abs(p.getTime()-captureTime)<1e-7?'row64-state':'row63-state';
   writeFileSync(out+'/'+captureName+'.json',JSON.stringify({time:p.getTime(),camera,
    bounds:{min:data.bounds.min.toArray(),max:data.bounds.max.toArray()},target:data.target.toArray(),dt:data.dt,roll:data.roll,samples,
    controller:{previous:data.previous?{position:data.previous.position.toArray(),quaternion:data.previous.quaternion.toArray()}:null,
     goal:data.goal?.toArray()??null,generation:data.generation,searchOffset:data.searchOffset,state:{...data.state}},
    scene:{geometries,objects},sourceHashes:result.sourceHashes}));
  };
 }
 if(process.argv[4]==='prefix-diagnose'){
  const recorded=new Set();
  globalThis.__prefix86Inspect=data=>{
   for(const kind of['original-first-step','occlusion','framing']){
    const needed=kind==='original-first-step'?Math.abs(p.getTime()-21.40833333333276)<1e-7:
     kind==='occlusion'?!data.state.visible:!data.state.framed;
    if(recorded.has(kind)||!needed)continue;
    recorded.add(kind);
    const measure=(position,quaternion)=>{
     const view=p.camera.clone();view.position.copy(position);view.quaternion.copy(quaternion);view.updateMatrixWorld(true);
     const ray=new T.Raycaster(),hits=[];
     for(const[endpoint,point]of data.points.entries()){
      ray.set(position,point.clone().sub(position).normalize());ray.far=position.distanceTo(point)-.02;
      const hit=ray.intersectObjects([p.map.group,p.marks.group,p.rocks.mesh],true)[0];
      if(hit)hits.push({endpoint,mesh:hit.object.name,instance:hit.instanceId,face:hit.faceIndex,distance:hit.distance,far:ray.far});
     }
     const projected=data.corners.map(point=>point.clone().project(view).toArray());
     return {blocked:hits.length,hits,projected,framed:projected.every(v=>Math.abs(v[0])<=.9&&Math.abs(v[1])<=.9&&v[2]>-1&&v[2]<1)};
    };
    const report={kind,time:p.getTime(),state:{...data.state},start:{position:data.start.toArray(),quaternion:data.startQuaternion.toArray()},
     end:{position:data.view.position.toArray(),quaternion:data.view.quaternion.toArray()},target:data.target.toArray(),
     destination:data.destination.toArray(),points:data.points.map(v=>v.toArray()),corners:data.corners.map(v=>v.toArray()),
     startOracle:measure(data.start,data.startQuaternion),endOracle:measure(data.view.position,data.view.quaternion)};
    writeFileSync(out+'/prefix-first-'+kind+'.json',JSON.stringify(report,null,2));
    console.log('first prefix',kind,JSON.stringify({time:report.time,start:report.startOracle.blocked,end:report.endOracle.blocked,startFramed:report.startOracle.framed,endFramed:report.endOracle.framed}));
   }
  };
 }
 await p.map.coast.ready;await p.collision.assetsReady;
 console.log(mode,'original assets ready');
 for(const[k,v]of Object.entries(window))if(k.startsWith('__'))globalThis[k]=v;
 globalThis.KeyboardEvent=class extends Event{constructor(type,values){
  super(type);this.key=values.key;this.repeat=false;Object.defineProperty(this,'target',{value:document.body});
 }};
 const renderer=__three.renderer,draw=renderer.render.bind(renderer);
 renderer.render=(s,c)=>{s.updateMatrixWorld(true);c.updateMatrixWorld(true);draw(s,c);};
 let last=null;
 const pathRay=new T.Raycaster();
 globalThis.__subject80Observe=dt=>{
  const s=p.subjectCamera?.state;
  if(!s||p.camRig.mode!=='cinematic'||!s.steps)return;
  const row={generation:s.generation,p:p.camera.position.clone(),q:p.camera.quaternion.clone()};
  const trace=result.trace;trace.steps++;trace.maxAttempts=Math.max(trace.maxAttempts,s.attempts);
  trace.maxQueries=Math.max(trace.maxQueries??0,s.queries??0);
  trace.maxQueryMs=Math.max(trace.maxQueryMs??0,s.index?.queryMs-(trace.lastQueryMs??0));
  trace.lastQueryMs=s.index?.queryMs??0;
  if(s.queries>s.queryLimit)trace.boundViolations++;
  if(s.complete)trace.clearSteps++;
  if(s.recovering)trace.recoverySteps=(trace.recoverySteps??0)+1;
  if(s.framed===false)trace.unframedSteps=(trace.unframedSteps??0)+1;
  if(s.visible===false)trace.occludedSteps=(trace.occludedSteps??0)+1;
  if(s.held)trace[s.held]=(trace[s.held]??0)+1;
  if(s.rotation>Math.PI*dt+1e-6||s.travel>60*dt+1e-6)trace.boundViolations++;
  if(last?.generation===row.generation){
   const travel=last.p.distanceTo(row.p),rotation=last.q.angleTo(row.q);
   trace.maxTravel=Math.max(trace.maxTravel,travel);trace.maxRotation=Math.max(trace.maxRotation,rotation);
   if(travel>60*dt+1e-6||rotation>Math.PI*dt+1e-6)trace.boundViolations++;
   if(mode!=='veto'&&travel>1e-7){
    pathRay.set(last.p,row.p.clone().sub(last.p).normalize());pathRay.near=1e-5;pathRay.far=travel;
    trace.pathChecks=(trace.pathChecks??0)+1;
    if(pathRay.intersectObjects([p.map.group,p.marks.group,p.rocks.mesh],true).length)
     trace.pathContactViolations=(trace.pathContactViolations??0)+1;
   }
  }
  motion.push({time:p.getTime(),dt,generation:s.generation,position:row.p.toArray(),quaternion:row.q.toArray(),
   travel:s.travel,rotation:s.rotation,framed:s.framed,visible:s.visible,recovering:s.recovering,held:s.held,queries:s.queries});
  last=row;
 };
 const original='/Users/liu/Code/wingsoffire-cg-continuity21-20261101/tools/glade-visibility.mjs';
 const {gladeVisibility}=await import(pathToFileURL(original));
 result.originalGateSha256=sha(readFileSync(original));
 __pause(true);__key('h');__setTime(11);console.log(mode,'head prefix complete');
 __teleport(120,70,400,Math.PI);__key('e');console.log(mode,'original arrival complete');
 result.phases=[];
 for(const[name,dt]of[['approach-1',1.5],['approach-2',4],['first-perch',14.5]]){
  const start=performance.now();__setTime(prefixCapture?Math.min(captureTime,__setTime(0)+dt):__setTime(0)+dt);
  result.phases.push({name,elapsedMs:performance.now()-start});save();
  console.log(mode,name,result.phases.at(-1).elapsedMs);
  if(prefixCapture&&__setTime(0)>=captureTime-1e-7)break;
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
 if(mode==='candidate'||mode==='veto'){
  const ray=new T.Raycaster(),originalRaycast=ray.intersectObjects.bind(ray);
  const obstructions=[];
  d.group.traverseVisible(o=>{
   const wing=o.name.startsWith('membrane'),crown=o.name==='horns'||o.name==='crest';
   if(!o.isMesh||(!wing&&!crown))return;
   const a=o.geometry.attributes.position;
   for(let i=0;i<a.count&&obstructions.length<4;i+=wing?23:20){
    const endpoint=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
    ray.set(p.camera.position,endpoint.clone().sub(p.camera.position).normalize());
    ray.far=endpoint.distanceTo(p.camera.position)-.02;
    const hit=originalRaycast([p.map.group,p.marks.group,p.rocks.mesh],true)[0];
    if(hit)obstructions.push({subject:o.name,vertex:i,mesh:hit.object.name,instance:hit.instanceId,
     face:hit.faceIndex,distance:hit.distance,far:ray.far,point:hit.point.toArray()});
   }
  });
  result.obstructions=obstructions;save();
 }
 assert.equal(meshes,70);assert.equal(triangles,79088);assert.equal(hidden,0);
 assert.equal(visibility.visibility.wingSamples,124);assert.equal(visibility.visibility.crownSamples,284);
 assert.equal(result.collisionSha256,'d70e1e1f1acc4a9361fdfee14c5836c8377921f9b031c5182a09b49cc7fba827');
 if(prefixCapture){
  result.status='PREFIX_CONTINUOUS_STATE_CAPTURE_ONLY';
  result.capture={time:__setTime(0),raw:visibility.visibility,framed:result.framed,solver:result.solver};
 }else if(mode==='veto'){
  const saved=p.camera.clone(),plan=result.solver.plan,ray=new T.Raycaster();
  p.camera.position.fromArray(plan.destination);p.camera.quaternion.fromArray(plan.quaternion);p.camera.updateMatrixWorld(true);
  const goalVisibility=gladeVisibility(),goalProjected=[];
  for(const x of[bounds.min.x,bounds.max.x])for(const y of[bounds.min.y,bounds.max.y])
   for(const z of[bounds.min.z,bounds.max.z])goalProjected.push(new T.Vector3(x,y,z).project(p.camera).toArray());
  const start=new T.Vector3().fromArray(result.solver.veto.start),end=p.camera.position.clone();
  ray.set(start,end.clone().sub(start).normalize());ray.near=1e-5;ray.far=start.distanceTo(end);
  const hits=ray.intersectObjects([p.map.group,p.marks.group,p.rocks.mesh],true);
  result.selectedGoal={visibility:goalVisibility.visibility,position:end.toArray(),projected:goalProjected,
   framed:goalProjected.every(v=>Math.abs(v[0])<=.9&&Math.abs(v[1])<=.9&&v[2]>-1&&v[2]<1),
   pathHits:hits.length,distance:ray.far};
  p.camera.copy(saved,false);p.camera.updateMatrixWorld(true);
  assert.equal(visibility.visibility.wingWorldBlocked,89);assert.equal(visibility.visibility.worldBlocked,112);
  assert.equal(result.solver.travel,0);assert(result.solver.pending);assert(result.solver.veto.rotation);
  assert.equal(result.solver.veto.framing,false);assert.equal(result.solver.veto.path,false);
  assert.equal(result.selectedGoal.visibility.wingWorldBlocked,0);assert.equal(result.selectedGoal.visibility.worldBlocked,0);
  assert(result.selectedGoal.framed);assert.equal(hits.length,0);
  result.status='OLD_ROTATION_VETO_AND_CLEAR_REACHABLE_GOAL_MEASURED';
 }else if(mode==='index'){
  const {createSceneRayIndex}=await import(new URL('../src/world/scene-ray-index.js',import.meta.url));
  const sources=[p.map.group,p.marks.group,p.rocks.mesh],index=createSceneRayIndex(sources);
  const identities=[];for(const source of sources)source.traverse(o=>{
   if(o.isMesh)identities.push([o,o.geometry,o.geometry.attributes.position,o.geometry.index]);
  });
  const start=performance.now();index.sync();const buildMs=performance.now()-start;
  const endpoints=[];d.group.traverseVisible(o=>{
   const wing=o.name.startsWith('membrane'),crown=o.name==='horns'||o.name==='crest';
   if(!o.isMesh||(!wing&&!crown))return;
   const a=o.geometry.attributes.position;
   for(let i=0;i<a.count;i+=wing?23:20)endpoints.push(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));
  });
  assert.equal(endpoints.length,408);
  const ray=new T.Raycaster(),triangle=T.Ray.prototype.intersectTriangle;
  let rawTriangleTests=0,rawMs=0,indexMs=0,comparisons=0,mismatches=0,blockedRays=0,clearRays=0;
  for(const origin of[p.camera.position.clone(),new T.Vector3(126.27296812982972,15.974003357431192,376.343067461888)]){
   for(const endpoint of endpoints){
    ray.set(origin,endpoint.clone().sub(origin).normalize());ray.far=origin.distanceTo(endpoint)-.02;
    let raw;const before=performance.now();
    T.Ray.prototype.intersectTriangle=function(...args){rawTriangleTests++;return triangle.apply(this,args);};
    try{raw=ray.intersectObjects(sources,true).length>0;}finally{T.Ray.prototype.intersectTriangle=triangle;}
    rawMs+=performance.now()-before;
    const indexedBefore=performance.now(),indexed=index.blocked(ray);indexMs+=performance.now()-indexedBefore;
    comparisons++;if(raw!==indexed)mismatches++;if(raw)blockedRays++;else clearRays++;
   }
  }
  assert.equal(mismatches,0,'exact original rendered-scene rays');assert(blockedRays>0&&clearRays>0);
  assert(index.stats.triangleTests<rawTriangleTests,'actual hot-path triangle work decreases');
  for(const[o,g,a,i]of identities){assert.equal(o.geometry,g);assert.equal(g.attributes.position,a);assert.equal(g.index,i);}
  const stats={...index.stats};index.dispose();index.dispose();
  assert.equal(index.stats.geometries,0);assert.equal(index.stats.instances,0);
  assert.throws(()=>index.blocked(ray),/disposed/);
  result.acceleration={comparisons,mismatches,blockedRays,clearRays,rawTriangleTests,
   indexedTriangleTests:stats.triangleTests,nodeTests:stats.nodeTests,objectTests:stats.objectTests,
   rawMs,indexMs,buildMs,stats,geometryIdentitiesUnchanged:true,disposed:true,
   rejectsConstantClearAnswer:blockedRays>0,rejectsConstantBlockedAnswer:clearRays>0};
  assert.equal(visibility.visibility.wingWorldBlocked,124);assert.equal(visibility.visibility.worldBlocked,284);
  result.status='EXACT_SCENE_RAY_ACCELERATION_PASS';completion.baseline=result;
 }else if(mode==='baseline'||mode==='default'){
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
  assert.equal(result.trace.pathContactViolations??0,0,'independent original scenery lens-path contact');
  assert(result.trace.maxAttempts<=25,'bounded preferred plus24-candidate search');
  assert.equal(result.solver.checked,408,'all original endpoints checked for the final clear view');
  result.status='FIRST_PERCH_ORIGINAL_GATE_PASS_CPU_ONLY';
  if(mode==='capture'){
   __setTime(__setTime(0)+2);__key('e');let index=0;
   for(const dt of[.15,.35,.7]){
    const end=__setTime(0)+dt;
    while(__setTime(0)<end&&__setTime(0)<captureTime-1e-7){__setTime(__setTime(0)+1/240);index++;}
    if(__setTime(0)>=captureTime-1e-7)break;
   }
   const raw=gladeVisibility(),box=new T.Box3().setFromObject(d.group,true),projected=[];
   for(const x of[box.min.x,box.max.x])for(const y of[box.min.y,box.max.y])for(const z of[box.min.z,box.max.z])
    projected.push(new T.Vector3(x,y,z).project(p.camera).toArray());
   result.capture={index:index-1,time:__setTime(0),raw,projected,solver:{...p.subjectCamera.state}};
   assert(Math.abs(result.capture.time-captureTime)<1e-7);
   result.status='ROW76_CONTINUOUS_STATE_CAPTURE_ONLY';save();
  }
  if(mode==='dense'){
   const deadline=Math.min(replayDeadline,JSON.parse(readFileSync(out+'/active.json')).started_at*1000+900000);
   const rows=[];result.dense={steps:rows,completed:false};save();
   const world=[p.map.group,p.marks.group,p.rocks.mesh];
   const triangle=T.Ray.prototype.intersectTriangle,profiles=[];
   const profile=(name,bounded)=>{
    let triangleTests=0;const before=performance.now();
    T.Ray.prototype.intersectTriangle=function(...args){triangleTests++;return triangle.apply(this,args);};
    let value;
    try{value=bounded?withRawRayBounds(world,gladeVisibility):gladeVisibility();}
    finally{T.Ray.prototype.intersectTriangle=triangle;}
    profiles.push({name,bounded,triangleTests,elapsedMs:performance.now()-before,visibility:value.visibility});
    return value;
   };
   const cameraBefore=p.camera.clone();
   for(const[name,position]of[['actual-clear',p.camera.position.clone()],['original-blocked',new T.Vector3(132.91183788771565,16.948557503120202,379.61466407919795)]]){
    p.camera.position.copy(position);p.camera.updateMatrixWorld(true);
    assert.deepEqual(profile(name,false),profile(name,true),'same-scene original raw oracle parity');
   }
   p.camera.copy(cameraBefore,false);p.camera.updateMatrixWorld(true);
   result.rawOracleProfiles=profiles;save();console.log('raw oracle profile',JSON.stringify(profiles));
   const snapshot=name=>{
    const started=performance.now();
    const blocked=[],original=T.Raycaster.prototype.intersectObjects;let endpoint=0;
    T.Raycaster.prototype.intersectObjects=function(...args){
     const hits=original.apply(this,args);
     if(hits.length){const h=hits[0];blocked.push({endpoint,mesh:h.object.name,instance:h.instanceId,face:h.faceIndex,distance:h.distance,far:this.far});}
     endpoint++;return hits;
    };
    let v;try{v=withRawRayBounds(world,gladeVisibility);}finally{T.Raycaster.prototype.intersectObjects=original;}
    const box=new T.Box3().setFromObject(d.group,true),projected=[];
    for(const x of[box.min.x,box.max.x])for(const y of[box.min.y,box.max.y])
     for(const z of[box.min.z,box.max.z])projected.push(new T.Vector3(x,y,z).project(p.camera).toArray());
    let meshes=0,triangles=0,hidden=0;
    d.group.traverse(o=>{if(o.isMesh&&!o.visible)hidden++;});
    d.group.traverseVisible(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
    return {name,time:__setTime(0),...v,blocked,framed:projected.every(v=>Math.abs(v[0])<=.9&&Math.abs(v[1])<=.9&&v[2]>-1&&v[2]<1),projected,meshes,triangles,hidden,oracleMs:performance.now()-started};
   };
   __setTime(__setTime(0)+2);result.dense.rest=snapshot('rest');__key('e');
   const segment=(name,target)=>{
    while(__setTime(0)<target){
     if(Date.now()>deadline)throw Error('Dense244 runtime budget reached; completed rows preserved, not a pass');
     __setTime(__setTime(0)+1/240);const row=snapshot(name);rows.push(row);
     appendFileSync(out+'/dense-rows.jsonl',JSON.stringify({index:rows.length-1,...row})+'\n');
     save();if(rows.length%20===0){
      const failed=rows.filter(r=>!r.framed||r.visibility.wingWorldBlocked||r.visibility.worldBlocked).length;
      appendFileSync(out+'/progress.md',`\n## Verified raw dense unit ${rows.length}\n\n${rows.length}/244 measured, ${failed} failing rows, ${244-rows.length} unmeasured.\nFull408 raw endpoints and unchanged complete bounds measured for every row.\n`);
      console.log('dense original endpoint steps',rows.length);
     }
    }
   };
   for(const[name,dt]of[['takeoff-1',.15],['takeoff-2',.35],['takeoff-3',.7]])segment(name,__setTime(0)+dt);
   const start=__setTime(0);for(const f of[.25,.5,.75,1])segment('flight-'+f,start+.8*f);
   result.dense.completed=true;
   result.dense.summary={steps:rows.length,membraneBlockedSteps:rows.filter(v=>v.visibility.wingWorldBlocked).length,
    crownBlockedSteps:rows.filter(v=>v.visibility.worldBlocked).length,unframedSteps:rows.filter(v=>!v.framed).length};
   assert.equal(rows.length,244);
   for(const row of rows){assert.equal(row.visibility.wingSamples,124);assert.equal(row.visibility.crownSamples,284);
    assert.equal(row.meshes,70);assert.equal(row.triangles,79088);assert.equal(row.hidden,0);}
   save();
   assert(rows.every(v=>!v.visibility.wingWorldBlocked&&!v.visibility.worldBlocked&&v.framed),'dense original endpoint visibility and full framing');
   assert.equal(result.trace.boundViolations,0);assert.equal(result.trace.pathContactViolations??0,0);
   result.status='DENSE244_ORIGINAL_GATE_PASS_CPU_ONLY';
  }
 }
 save();console.log(JSON.stringify({status:result.status,visibility:visibility.visibility,framed:result.framed,
  camera:visibility.camera.position,trace:result.trace,solver:result.solver}));
}catch(e){result.status='FAIL';result.error=String(e.stack??e).replace(/data:text\/javascript;base64,[A-Za-z0-9+/=]+/g,'<cpu-bundle>');save();console.error(result.error);process.exitCode=1;}
finally{
 if(ownedSolver){ownedSolver.dispose();result.cleanup={disposed:ownedSolver.state.disposed,
  geometries:ownedSolver.state.index.geometries,instances:ownedSolver.state.index.instances};
  assert.deepEqual(result.cleanup,{disposed:true,geometries:0,instances:0});save();}
 writeFileSync(out+'/'+mode+'-motion.json',JSON.stringify(motion));
}
