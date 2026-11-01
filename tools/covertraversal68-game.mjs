import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {launch,open} from './atrium36-browser.mjs';
import {closeOwnedBrowser} from './supportsequence53-close.mjs';
const out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const translated=process.argv.includes('translated'),candidate=process.argv.includes('candidate');
const sequence=process.argv.includes('sequence');
const floorEdge=process.argv.includes('floor-edge');
if(sequence&&(!translated||!candidate||!['http://127.0.0.1:5326','http://127.0.0.1:5330','http://127.0.0.1:5332','http://127.0.0.1:5334','http://127.0.0.1:5336','http://127.0.0.1:5338','http://127.0.0.1:5340'].includes(process.env.ORIGIN)))
 throw Error('Sequence requires translated candidate and assigned port5326,5330,5332,5334 or5336');
const hash=b=>createHash('sha256').update(b).digest('hex');
const root=new URL('../',import.meta.url);
const files=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(new URL(e.name+'/',dir)):[new URL(e.name,dir)]);
const paths=[...files(new URL('src/',root)),...files(new URL('public/',root)),
 new URL(import.meta.url),new URL('slopecontact52-witness.mjs',import.meta.url),
 new URL('supportsequence53-close.mjs',import.meta.url),new URL('slopecontact52-verify.mjs',import.meta.url),
 new URL('supportsequence53-regression.mjs',import.meta.url),new URL('atrium36-browser.mjs',import.meta.url)];
paths.push(new URL('seamrepair54-regression.mjs',import.meta.url));
paths.push(new URL('seamdeparture55-regression.mjs',import.meta.url));
writeFileSync(resolve(out,'provenance.json'),JSON.stringify({started:new Date().toISOString(),
 cwd:root.pathname,branch:execFileSync('git',['-C',root.pathname,'branch','--show-current'],{encoding:'utf8'}).trim(),
 base:execFileSync('git',['-C',root.pathname,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 sequence,translated,candidate,origin:process.env.ORIGIN,assignedPort:Number(new URL(process.env.ORIGIN||'http://127.0.0.1:5326').port),translation:translated?[-650,100,500]:null,
 files:Object.fromEntries(paths.map(p=>[p.pathname.slice(root.pathname.length),hash(readFileSync(p))])),
 limits:'Headless SwiftShader; no GPU/FPS/CG claim. Exact original z11/37 and historical gates unchanged.'},null,2));
for(const p of ['src/dragon/flight.js','src/world/collision.js','tools/slopecontact52-game.mjs'])
 writeFileSync(resolve(out,p.replaceAll('/','-')),readFileSync(new URL(p,root)));
const report={started:new Date().toISOString(),exactStart:sequence?null:[0,28,3],
 requestedStart:sequence&&floorEdge?[-650,128,495]:(translated?[-650,128,503]:[0,28,3]),
 translation:translated?[-650,100,500]:null,
 sequence,rows:[],captures:[],errors:[],segments:[]};
const save=()=>writeFileSync(resolve(out,'game.json'),JSON.stringify(report,null,2));
const browser=await launch(),timer=setTimeout(()=>browser.process()?.kill('SIGTERM'),360000);timer.unref();
try{
 const page=await open(browser,'/?q=high');
 page.on('pageerror',e=>report.errors.push(String(e)));
 report.setup=await page.evaluate(async translated=>{
  await __world.map.coast.ready;
  const {rectangle,meshFor,witness}=await import('/tools/slopecontact52-witness.mjs');
  const T=__three.THREE,d=__dragon.instance,f=d.flight,c=__world.collision;
  const surfaces=[rectangle('registered-finite-floor',[0,20,0],[1,0,0],[0,0,1],16,16),
   rectangle('authored-slope-z',[0,21,8],[1,0,0],[0,-.3,1],12,8*Math.hypot(1,.3))];
  // Add visible fixture, retaining every original world source.
  if(translated)for(const s of surfaces)s.center.add(new T.Vector3(-650,100,500));
  const mesh=new T.Group();for(const s of surfaces){const m=meshFor(s);
   const p=m.geometry.attributes.position,a=new T.Vector3().fromBufferAttribute(p,0),
    b=new T.Vector3().fromBufferAttribute(p,1),cc=new T.Vector3().fromBufferAttribute(p,2);
   s.corners=Array.from({length:4},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).toArray());
   s.center.copy(a).add(cc).multiplyScalar(.5);
   s.u.copy(cc).sub(b);s.width=s.u.length();s.u.normalize();
   s.v.copy(b).sub(a);s.depth=s.v.length();s.v.normalize();
   s.normal.copy(s.u).cross(s.v).normalize();if(s.normal.y<0)s.normal.negate();
   m.material=new T.MeshStandardMaterial({color:0xb88048,roughness:1,side:T.DoubleSide});mesh.add(m);}
  __three.scene.add(mesh);
  const {createCollision}=await import('/src/world/collision.js');
  const added=createCollision({sources:[mesh]});
  // Rebuild with all original descriptors, plus the visible authored fixture.
  const rebuilt=createCollision({sources:[__world.marks.group,__world.rocks.mesh,mesh],terrain:__world.map.terrain,
   geometricCoverRefinement:true});
  await rebuilt.assetsReady;
  window.__s52={surfaces,mesh,witness,added,original:c,rebuilt};
  return {ground:f.ground(0,3),coast:__world.map.coast.state,
   triangles:surfaces.map(s=>({name:s.name,corners:s.corners,center:s.center.toArray(),
    normal:s.normal.toArray(),width:s.width,depth:s.depth})),
   originalTriangles:c.triCount,rebuiltTriangles:rebuilt.triCount};
 },translated);
 save();console.log('exact fixture setup',JSON.stringify(report.setup));
 report.registration=await page.evaluate(async({translated,candidate,sequence,floorEdge})=>{
  const c=__world.collision, r=__s52.rebuilt;
  Object.defineProperties(c,Object.getOwnPropertyDescriptors(r));
  __world.tour?.stop();__world.input.reset({holdCourse:true});
  __teleport(...(sequence&&floorEdge?[-650,128,495,0]:(translated?[-650,128,503,0]:[0,28,3,0])));
  const d=__dragon.instance;window.__s52trusted=[];
  addEventListener('keydown',e=>__s52trusted.push({key:e.key,trusted:e.isTrusted}));
  c.lastEnvelope=c.protectObject(d.group,d.flight);c.usePosedBodyEnvelope(d.flight);
  c.lastEnvelope=c.protectObject(d.group,d.flight);c.useAcceptedPoseTransaction(d.flight);
  c.useContactAwareAdvancement(d.flight);
  const apply=d._applyPose;d._applyPose=function(...args){c.beginPose(this);return apply.apply(this,args);};
  const {installStanceFeedbackWithExactSupport}=await import('/src/assettrial/exactpaw45-pose.js');
  const {createCompactFoldTrial}=await import('/src/assettrial/compactfold45.js');
  const exact=installStanceFeedbackWithExactSupport(d,__three.renderer.domElement),fold=createCompactFoldTrial(d);
  exact.setEnabled(true);fold.setEnabled(true);__s52.exact=exact;__s52.fold=fold;
  d.flight.finiteSupportLanding=candidate;
  __s52.observations=[];
  __s52.moves=[];
  __s52.phase='entry';
  __s52.intents=[];
  const floor=d.flight._floor;d.flight._floor=function(){
   const value=floor.call(this),x=this.position.x,z=this.position.z;
   __s52.intents.push({phase:__s52.phase,root:this.position.toArray(),input:{...this.input},
    pitch:this.pitch,speed:this.speed,floor:value,
    here:c.contactHeight(x,z,this.position.y),
    ahead:c.contactHeight(x+Math.sin(this.heading)*36,z+Math.cos(this.heading)*36,this.position.y),
    terrainHere:this.ground(x,z)});
   return value;
  };
  const resolve=c.resolve;c.resolve=function(f,dt){
   if(f===d.flight&&__s52.phase==='outside'&&!__s52.outsideSweep){
    const desired=f.position.clone(),original=c.inspectRootSweep(f,desired);
    const start=new __three.THREE.Vector3(...original.root),move=desired.clone().sub(start);
    const probe=fraction=>c.inspectRootSweep(f,start.clone().add(
     new __three.THREE.Vector3(move.x*fraction,move.y,move.z*fraction)));
    const ascent=probe(0);let lo=0,hi=1;
    if(!ascent.blockers.length)for(let i=0;i<16;i++){
     const mid=(lo+hi)/2;if(probe(mid).blockers.length)hi=mid;else lo=mid;
    }
    __s52.outsideSweep={root:original.root,requested:move.toArray(),covers:original.covers,
     blockers:original.blockers.length,firstBlocker:original.blockers[0],
     ascentBlockers:ascent.blockers.length,feasibleHorizontalFraction:lo,
     feasible:[move.x*lo,move.y,move.z*lo]};
   }
   const proposed=f.position.toArray(),result=resolve(f,dt);
   if(f===d.flight&&result&&!__s52.firstClip){
    const meshes=[];d.group.updateMatrixWorld(true);d.group.traverseVisible(o=>{
     if(o.isMesh)meshes.push({name:o.name,position:Array.from(o.geometry.attributes.position.array),
      index:o.geometry.index?Array.from(o.geometry.index.array):null,matrix:o.matrixWorld.toArray()});
    });
    __s52.firstClip={phase:__s52.phase,time:__setTime(0),resolved:f.position.toArray(),
     sweep:c.inspectRootSweep(f,new __three.THREE.Vector3(...proposed)),meshes};
    const clip=__s52.firstClip,T=__three.THREE,move=new T.Vector3(...clip.sweep.move);
    clip.alternatives={};
    for(const [name,v] of [['commanded-ascent-only',new T.Vector3(0,move.y,0)],
      ['commanded-backward',new T.Vector3(-move.x,move.y,-move.z)]]){
     const check=c.inspectRootSweep(f,new T.Vector3(...clip.sweep.root).add(v));
     clip.alternatives[name]={move:v.toArray(),clear:check.blockers.length===0,blockers:check.blockers};
    }
    const bounds=new T.Box3().setFromObject(d.group,true);
    bounds.union(bounds.clone().translate(move));
    clip.otherWorld={triangles:0,overlap:[],sweptBounds:{min:bounds.min.toArray(),max:bounds.max.toArray()}};
    for(const source of [__world.marks.group,__world.rocks.mesh,__world.map.terrain,__world.map.coast.group]){
     source.updateWorldMatrix(true,true);source.traverse(o=>{
      if(!o.isMesh)return;const p=o.geometry.attributes.position,idx=o.geometry.index;
      for(let i=0;i<(idx?.count??p.count);i+=3){
       clip.otherWorld.triangles++;
       const vs=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(i+k):i+k).applyMatrix4(o.matrixWorld));
       if(new T.Box3().setFromPoints(vs).intersectsBox(bounds))
        clip.otherWorld.overlap.push({mesh:o.name,triangle:i/3,vertices:vs.map(v=>v.toArray())});
      }
     });
    }
   }
   if(f===d.flight)__s52.moves.push({phase:__s52.phase,time:__setTime(0),
    proposed,resolved:f.position.toArray(),speed:f.speed,pitch:f.pitch,heading:f.heading,
    perched:f.perched,landing:!!f.landing,input:{...f.input},result});
   return result;
  };
  const wingSignature=()=>d.wings.map(w=>[w.mem,w.memArm].map(m=>{
   const p=m.geometry.attributes.position.array;
   // Every actual membrane coordinate contributes, not just a few vertices.
   let sum=0,weighted=0;for(let i=0;i<p.length;i++){sum+=p[i];weighted+=p[i]*(i%97+1);}
   return [sum,weighted];
  }));
  const protect=c.protectObject;c.protectObject=function(group,f){
   const proposal=group===d.group?{root:f.position.toArray(),wing:wingSignature()}:null;
   const envelope=protect(group,f);
   if(group===d.group)__s52.observations.push({time:__setTime(0),root:f.position.toArray(),perched:f.perched,
    heading:f.heading,speed:f.speed,pitch:f.pitch,input:{...f.input},
    presentationRoot:group.position.toArray(),supportBlend:d._supportBlend,
    envelope,phase:__s52.phase,proposal,wing:wingSignature()});
   return envelope;
  };
  return {root:d.flight.position.toArray(),height:c.contactHeight(0,3,28)};
 },{translated,candidate,sequence,floorEdge});
 const step=async(n,phase='legacy')=>{
  const profile=phase==='second-settle'&&process.env.BUDGET_PROFILE==='1'?
   await page.createCDPSession():null;
  if(profile){
   await profile.send('Profiler.enable');
   await profile.send('Profiler.startPreciseCoverage',{callCount:true,detailed:false});
   await profile.send('Profiler.start');
  }
  try{return await page.evaluate(({n,phase})=>{
   __s52.phase=phase;
   const r=__three.renderer,draw=r.render;r.render=()=>{};
   try{__setTime(__setTime(0)+(n-.5)/120);}finally{r.render=draw;}
  },{n,phase});}
  finally{if(profile){
   const coverage=await profile.send('Profiler.takePreciseCoverage');
   const cpu=await profile.send('Profiler.stop');
   writeFileSync(resolve(out,'second-settle-coverage.json'),JSON.stringify(coverage));
   writeFileSync(resolve(out,'second-settle-cpu.json'),JSON.stringify(cpu));
   await profile.send('Profiler.stopPreciseCoverage');await profile.detach();
  }}
 };
 const capture=async name=>{
  const state=await page.evaluate(()=>{
   const d=__dragon.instance,f=d.flight,T=__three.THREE,s=__s52;
   const p=f.position;__cam([p.x+17,p.y+8,p.z+17],[p.x,p.y-.5,p.z]);
   const physical=s.witness(d.group,s.surfaces),paws=[0,1,2,3].map(i=>{
    let minimum=Infinity,covered=0;d.group.traverseVisible(o=>{if(o.isMesh&&new RegExp('^(toe|footclaw)'+i).test(o.name)){
     const w=s.witness(o,s.surfaces);minimum=Math.min(minimum,w.minimum);covered+=w.covered;}});
    return {minimum,covered};});
   const bounds=new T.Box3().setFromObject(d.group,true),v=new T.Vector3();
   let otherTriangles=0,overlapTriangles=0,otherCeiling=-Infinity,highest=null;
   for(const source of [__world.marks.group,__world.rocks.mesh,__world.map.terrain,__world.map.coast.group]){
    source.updateWorldMatrix(true,true);source.traverse(o=>{
     if(!o.isMesh)return;const p=o.geometry.attributes.position,idx=o.geometry.index;
     for(let i=0;i<(idx?.count??p.count);i+=3){
      otherTriangles++;const vs=[0,1,2].map(k=>v.fromBufferAttribute(p,idx?idx.getX(i+k):i+k).applyMatrix4(o.matrixWorld).clone());
      if(Math.max(...vs.map(v=>v.x))<bounds.min.x||Math.min(...vs.map(v=>v.x))>bounds.max.x||
       Math.max(...vs.map(v=>v.z))<bounds.min.z||Math.min(...vs.map(v=>v.z))>bounds.max.z)continue;
      overlapTriangles++;const top=Math.max(...vs.map(v=>v.y));
      if(top>otherCeiling){otherCeiling=top;highest={mesh:o.name,triangle:i/3,vertices:vs.map(v=>v.toArray())};}
     }
    });
   }
   const otherWorld={otherTriangles,overlapTriangles,otherCeiling,actorMinimum:bounds.min.y,
    clear:bounds.min.y>=otherCeiling,highest,method:'Every actual triangle XZ-AABB, conservative full actor lower bound'};
   const coverProof=[];
   const covers=__world.collision.inspectTriangleCovers(f);
   d.group.traverseVisible(o=>{
    if(!o.isMesh)return;
    const p=o.geometry.attributes.position,idx=o.geometry.index,scale=o.matrixWorld.getMaxScaleOnAxis();
    const ranges=covers.filter(s=>s.mesh===o.name).sort((a,b)=>a.start-b.start);
    let end=0,maximumExcess=-Infinity,complete=true;
    for(const s of ranges){
     complete&&=(s.start===end||(s.triangle&&s.end===end))&&(s.end-s.start)%3===0;end=s.end;
     const center=new T.Vector3(...s.center);
     for(let i=0;i<(s.triangle?3:s.end-s.start);i++){
      if(s.triangle)v.fromArray(s.triangle[i]);
      else v.fromBufferAttribute(p,idx?idx.getX(s.start+i):s.start+i).applyMatrix4(o.matrixWorld);
      maximumExcess=Math.max(maximumExcess,v.distanceTo(center)+.03*scale-s.radius);
     }
    }
    coverProof.push({mesh:o.name,triangles:end/3,covers:ranges.length,
     complete:complete&&end===(idx?.count??p.count),maximumExcess});
   });
   const objects=[],meshes=[];d.group.traverse(o=>{
    objects.push({name:o.name,type:o.type,p:o.position.toArray(),q:o.quaternion.toArray(),s:o.scale.toArray(),visible:o.visible});
    if(o.isMesh)meshes.push({name:o.name,position:Array.from(o.geometry.attributes.position.array),
     index:o.geometry.index?Array.from(o.geometry.index.array):null,matrix:o.matrixWorld.toArray()});});
   return {root:p.toArray(),perched:f.perched,landing:f.landing,heading:f.heading,pitch:f.pitch,roll:f.roll,
    physical,otherWorld,paws,allInBand:paws.every(p=>p.covered&&p.minimum>=0&&p.minimum<=.03),
    envelope:__world.collision.lastEnvelope,coverProof,support:JSON.parse(JSON.stringify(s.exact.state)),
    controls:{...f.controls},objects,meshes};
  });
  writeFileSync(resolve(out,name+'-pose.json'),JSON.stringify(state));
  const {objects,meshes,...brief}=state;report.rows.push({name,...brief});save();
  const path=resolve(out,name+'.png');await page.screenshot({path});
  report.captures.push({name,path,sha256:createHash('sha256').update(readFileSync(path)).digest('hex'),width:1600,height:900});save();
  console.log(name,JSON.stringify(brief));
 };
 await capture('00-entry');await page.keyboard.press('e');
 report.request=await page.evaluate(()=>__dragon.instance.flight.landing);save();
 if(sequence){await step(12,'first-approach');await capture('00a-approach');}
 await step(480,sequence?'first-contact-descent':'legacy');await capture('01-natural-red');
 if(sequence){
  await step(120,'first-settle');await capture('02-sustained');
  const heading=await page.evaluate(()=>__dragon.instance.flight.heading);
  await page.keyboard.press('e');await step(6,'first-departure');await capture('03-departure');
  await page.keyboard.down('a');await step(floorEdge?72:48,'turn');await page.keyboard.up('a');await capture('04-turn');
  report.headingChange=await page.evaluate(h=>__dragon.instance.flight.heading-h,heading);
  await page.keyboard.press('e');
  report.secondRequest=await page.evaluate(()=>__dragon.instance.flight.landing);save();
  await step(30,'second-approach');await capture('05-second-approach');
  await step(480,'second-settle');await capture('06-second-settle');
  await step(120,'second-sustained');await capture('07-second-sustained');
  await page.keyboard.press('e');await step(24,'edge-departure');await capture('08-edge-transition');
  await page.keyboard.down('w');await step(180,'outside');await page.keyboard.up('w');await capture('09-outside');
 }else if(candidate){
  await step(480);await capture('02-sustained');
  await step(480);await capture('03-sustained');
  const heading=await page.evaluate(()=>__dragon.instance.flight.heading);
  await page.keyboard.press('e');await step(24);await capture('04-trusted-departure');
  await page.keyboard.down('a');await step(120);await page.keyboard.up('a');await capture('05-trusted-turn');
  report.headingChange=await page.evaluate(h=>__dragon.instance.flight.heading-h,heading);
 }
 report.trusted=await page.evaluate(()=>__s52trusted);
 report.observations=await page.evaluate(()=>__s52.observations);
 report.moves=await page.evaluate(()=>__s52.moves);
 report.outsideSweep=await page.evaluate(()=>__s52.outsideSweep??null);
 writeFileSync(resolve(out,'outside-sweep.json'),JSON.stringify(report.outsideSweep,null,2));
 const firstClip=await page.evaluate(()=>__s52.firstClip??null);
 writeFileSync(resolve(out,'first-clip.json'),JSON.stringify(firstClip));
 report.intents=await page.evaluate(()=>__s52.intents);
 report.animation={observations:report.observations.length,
  rejected:report.observations.filter(r=>r.envelope.poseRejected).length,
  presentedWingSignatures:new Set(report.observations.map(r=>JSON.stringify(r.wing))).size};
 for(const phase of new Set(report.observations.map(r=>r.phase))){
  const rows=report.observations.filter(r=>r.phase===phase);
  const moving=rows.slice(1).filter((r,i)=>Math.hypot(...r.root.map((v,k)=>v-rows[i].root[k]))>1e-8).length;
  const rejected=rows.filter(r=>r.envelope.poseRejected).length;
  report.segments.push({phase,steps:rows.length,rejectedProposals:rejected,
   unrejectedProposals:rows.length-rejected,
   acceptedPresentations:rows.filter(r=>r.envelope.accepted).length,movingSteps:moving,
   changedProposalPresentations:rows.filter(r=>JSON.stringify(r.proposal.wing)!==JSON.stringify(r.wing)).length,
   proposedWingSignatures:new Set(rows.map(r=>JSON.stringify(r.proposal.wing))).size,
   presentedWingSignatures:new Set(rows.map(r=>JSON.stringify(r.wing))).size,
   rootDistance:rows.slice(1).reduce((s,r,i)=>s+Math.hypot(...r.root.map((v,k)=>v-rows[i].root[k])),0)});
 }
 const settled=report.rows.filter(r=>['01-natural-red','02-sustained','03-sustained'].includes(r.name));
 report.checks={naturalLanding:settled.length>0&&settled.every(r=>r.perched),
  allFourPawsInOriginalBand:settled.length>0&&settled.every(r=>r.allInBand),
  completeFiniteSafety:report.rows.every(r=>r.physical.clear&&r.physical.triangles===79088&&r.physical.hidden===0),
  otherWorldSafety:report.rows.every(r=>r.otherWorld.clear),
  trustedInput:report.trusted.length>0&&report.trusted.every(r=>r.trusted),
  departure:!candidate||report.rows.find(r=>r.name===(sequence?'03-departure':'04-trusted-departure'))?.perched===false,
  turning:!candidate||Math.abs(report.headingChange)>.01,
  advancingPresentation:report.animation.presentedWingSignatures>20,noErrors:report.errors.length===0,
  originalWorldRetained:report.setup.coast.status==='loaded'&&report.setup.rebuiltTriangles===report.setup.originalTriangles+4};
 if(sequence){
  const second=report.rows.filter(r=>['06-second-settle','07-second-sustained'].includes(r.name));
  report.checks.secondNaturalSettle=second.length===2&&second.every(r=>r.perched&&r.allInBand);
  report.checks.outsideNoContact=report.rows.some(r=>r.name==='09-outside'&&!r.perched&&r.physical.covered===0&&r.paws.every(p=>p.covered===0));
 }
 report.status=Object.values(report.checks).every(Boolean)?'PASS':'FAIL';save();
 if(report.status==='FAIL')process.exitCode=1;
}catch(e){report.error=e.stack;report.status='FAIL';save();throw e;}
finally{clearTimeout(timer);report.teardown=await closeOwnedBrowser(browser);save();}
