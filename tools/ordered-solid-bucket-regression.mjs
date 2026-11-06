import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';

const source=readFileSync(new URL('../src/world/collision.js',import.meta.url),'utf8');
const three=import.meta.resolve('three');
let serial=0;
async function load(mode){
 let code=source.replace("from 'three'",`from '${three}'`)
  .replace("from './triangle-contact.js'",`from '${new URL('../src/world/triangle-contact.js',import.meta.url)}'`);
 const begin=code.indexOf('        const nodes = bucketBounds.get(a) ?? buildBucketBounds(a);');
 const body=code.indexOf('            if (onSupport(t, support)) continue;',begin);
 assert(begin>=0&&body>begin);
 if(mode==='flat'){
  code=code.slice(0,begin)+'        for (const t of a) {\n'+code.slice(body);
  const close='          }\n        }\n      }\n    }\n    return found ? Math.sqrt(bd) : -1;';
  assert(code.includes(close));code=code.replace(close,'        }\n      }\n    }\n    return found ? Math.sqrt(bd) : -1;');
  code=code.replace('        for (const t of a) {\n            if (onSupport',
   '        for (const t of a) {\n          globalThis.__bucketRegression.scans++;\n            if (onSupport');
 }else{
  code=code.replace('            const t = a[j];','            const t = a[j]; globalThis.__bucketRegression.scans++;');
  if(mode==='reverse'){
   const order='const left = build(start, middle), right = build(middle, end);';
   assert(code.includes(order));code=code.replace(order,'const right = build(middle, end), left = build(start, middle);');
  }
 }
 code=code.replace('  const nodes = [];\n  const build =','  const nodes = []; globalThis.__bucketRegression.trees++;\n  const build =');
 code=code.replace('    nodes.push(node);','    nodes.push(node); globalThis.__bucketRegression.nodes++;');
 code=code.replace('      const t = bucket[i];','      const t = bucket[i]; globalThis.__bucketRegression.buildReferences++;');
 const hs=code.indexOf('  const hasSolidWithin ='),he=code.indexOf('  /** +Y ray',hs);
 assert(hs>=0&&he>hs,'existing exact Boolean query is available to the test only');
 let boolean=code.slice(hs,he);
 if(mode==='inclusive')boolean=boolean.replace('if (d2 < bd) return true;','if (d2 <= bd) return true;');
 if(mode==='aabb')boolean=boolean.replace('closestOnTri(t, p.x, p.y, p.z, _q);','return true; closestOnTri(t, p.x, p.y, p.z, _q);');
 if(mode==='staleStamp')boolean=boolean.replace('const stamp = ++query;','const stamp = query;');
 boolean=boolean.replace('const t = a[j];','const t = a[j]; globalThis.__bucketRegression.booleanScans++;')
  .replace('closestOnTri(t, p.x, p.y, p.z, _q);','globalThis.__bucketRegression.booleanExactTests++; closestOnTri(t, p.x, p.y, p.z, _q);');
 code=code.slice(0,hs)+boolean+code.slice(he);
 code=code.replace('closestOnTri(t, p.x, p.y, p.z, _q);','globalThis.__bucketRegression.nearestExactTests++; closestOnTri(t, p.x, p.y, p.z, _q);');
 const api='nearest: (p, maxDist) => nearest(p, maxDist),';
 assert(code.includes(api));
 code=code.replace(api,api+'\n    nearestEvidence:(p,r,support=null)=>{const distance=nearest(p,r,support);return {distance,point:_point.toArray(),normal:_normal.toArray()};}, hasSolidWithin:(p,r,support=null)=>hasSolidWithin(p,r,support), sharedEvidence:()=>({point:_point.toArray(),normal:_normal.toArray()}),');
 return (await import('data:text/javascript;base64,'+Buffer.from(code+`\n// ${serial++}`).toString('base64'))).createCollision;
}
const reset=()=>globalThis.__bucketRegression={scans:0,trees:0,nodes:0,buildReferences:0,booleanScans:0,booleanExactTests:0,nearestExactTests:0};
const mesh=positions=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));return new THREE.Mesh(g);};
const tie=()=>{
 const p=[2,4,2,2,4,4,4,4,3];
 for(let i=0;i<128;i++)p.push(2,100+i,2,2,100+i,4,4,100+i,3);
 p.push(4,2,2,4,4,2,4,3,5);
 return mesh(p);
};
const layers=(count,wide)=>{
 const p=[];
 for(let i=0;i<count;i++){
  const y=i*.04-20,a=wide?-1.2:.1,b=wide?1.2:5.9;
  p.push(a,y,a,a,y,b,b,y,b,a,y,a,b,y,b,b,y,a);
 }
 return mesh(p);
};
reset();
const create=await load('ordered'),flat=await load('flat'),reverse=await load('reverse');
const point=new THREE.Vector3(3,3,3);
const tieSource=tie(),a=create({sources:[tieSource]}),b=flat({sources:[tieSource]});
assert.deepEqual(a.nearestEvidence(point,2),b.nearestEvidence(point,2));
assert.deepEqual(a.nearestEvidence(point,2).point,[3,4,3],'first equal-distance source triangle owns point and normal');
assert.deepEqual(a.nearestEvidence(point,2,new THREE.Plane(new THREE.Vector3(0,1,0),-4)),
 b.nearestEvidence(point,2,new THREE.Plane(new THREE.Vector3(0,1,0),-4)),'support exclusion still precedes exact nearest evaluation');
assert.deepEqual(a.nearestEvidence(point,1),b.nearestEvidence(point,1),'strict max-distance boundary and retained shared writes');
const reversed=reverse({sources:[tieSource]});
assert.throws(()=>assert.deepEqual(reversed.nearestEvidence(point,2).point,[3,4,3]),assert.AssertionError,
 'negative control: reversed spatial traversal must lose original equal-distance ownership');

let queries=4,orderedScans=0,flatScans=0;
for(const [count,wide]of [[2048,false],[6000,true]]){
 const object=layers(count,wide),parent=new THREE.Group();parent.rotation.set(.04,.03,.02);parent.add(object);
 const candidate=create({sources:[parent]}),reference=flat({sources:[parent]});
 for(let i=0;i<60;i++){
  const p=new THREE.Vector3((i%5)*.5-1,((i*31)%count)*.04-20+.013,(i%7)*.4-1);
  if(i%6===0)p.x=6+(i%2?1e-10:0);
  const r=[.08,.8,3.4,4,24,256][i%6];
  reset();const actual=candidate.nearestEvidence(p,r);orderedScans+=globalThis.__bucketRegression.scans;
  reset();const expected=reference.nearestEvidence(p,r);flatScans+=globalThis.__bucketRegression.scans;
  assert.deepEqual(actual,expected,'cold/warm local and coarse queries retain distance, point, normal and no-hit writes');
  queries++;
 }
 const peer=create({sources:[parent]});
 for(let i=0;i<8;i++){
  const p=new THREE.Vector3(.2,i*.12-2,.1);
  assert.deepEqual(candidate.nearestEvidence(p,2),reference.nearestEvidence(p,2));
  assert.deepEqual(peer.nearestEvidence(p,2),reference.nearestEvidence(p,2),'interleaved indexes share immutable records without stamp alias');
  queries+=2;
 }
 // Merging creates a different bucket array. Moving/revising geometry creates
 // new baked records, while old collision instances retain their exact world.
 const addition=tie();addition.position.set(-2,-1,-2);
 const merged=create({sources:[parent,addition]}),mergedFlat=flat({sources:[parent,addition]});
 assert.deepEqual(merged.nearestEvidence(point,3),mergedFlat.nearestEvidence(point,3));queries++;
 object.geometry.attributes.position.setY(0,-40);object.geometry.attributes.position.needsUpdate=true;
 parent.position.y+=2;
 const changed=create({sources:[parent]}),changedFlat=flat({sources:[parent]});
 assert.deepEqual(changed.nearestEvidence(point,4),changedFlat.nearestEvidence(point,4));queries++;
 assert.deepEqual(candidate.nearestEvidence(point,4),reference.nearestEvidence(point,4),'old baked ownership survives re-registration');queries++;
}
assert(orderedScans<flatScans*.1,'ordered bounds remove dominant rejected enumeration, not geometry');
let booleanQueries=0;
function booleanParity(candidate,reference,p,r,support=null){
 const expected=reference.nearestEvidence(p,r,support).distance>=0;
 const evidence=candidate.sharedEvidence();
 assert.equal(candidate.hasSolidWithin(p,r,support),expected,'exact existence equals full strict nearest predicate');
 assert.deepEqual(candidate.sharedEvidence(),evidence,'Boolean discovery never overwrites response point/normal');
 booleanQueries++;
 return expected;
}
const boundarySource=mesh([0,0,0,0,0,12,16,0,0]),boundaryPoint=new THREE.Vector3(11,0,10);
const boundary=create({sources:[boundarySource]}),boundaryFlat=flat({sources:[boundarySource]});
for(const r of [0,1,4,5-1e-9,5,5+1e-9,24,256])
 booleanParity(boundary,boundaryFlat,boundaryPoint,r);
assert.equal(boundary.nearestEvidence(boundaryPoint,5).distance,-1,'exact integer3/4/5 edge-distance boundary is excluded');
assert.equal(boundary.hasSolidWithin(boundaryPoint,5),false);
assert.equal(boundary.hasSolidWithin(boundaryPoint,5+1e-9),true);
assert.equal(booleanParity(boundary,boundaryFlat,new THREE.Vector3(4,1,3),2,
 new THREE.Plane(new THREE.Vector3(0,1,0),0)),false,'support exclusion still applies');
const empty=create({sources:[]}),emptyFlat=flat({sources:[]});
for(const r of [0,.01,4,4+1e-9,256])booleanParity(empty,emptyFlat,point,r);
for(const[count,wide]of [[2048,false],[6000,true]]){
 const object=layers(count,wide),parent=new THREE.Group();parent.rotation.set(.04,.03,.02);parent.add(object);
 const candidate=create({sources:[parent]}),reference=flat({sources:[parent]}),peer=create({sources:[parent]});
 for(let i=0;i<72;i++){
  const p=new THREE.Vector3((i%5)*.5-1,((i*31)%count)*.04-20+.013,(i%7)*.4-1);
  if(i%6===0)p.x=6+(i%2?1e-10:0);
  const r=[0,.08,.8,3.4,4,4+1e-9,24,256][i%8];
  booleanParity(candidate,reference,p,r);
  booleanParity(peer,reference,p,r);
  // Response calls still produce identical strict ties after either Boolean
  // truth value, including a following miss that retains response evidence.
  const seedPoint=new THREE.Vector3(0,0,0);
  const expected=reference.nearestEvidence(seedPoint,256);
  assert(expected.distance>=0);
  assert.deepEqual(candidate.nearestEvidence(seedPoint,256),expected);
  const saved=candidate.sharedEvidence();
  candidate.hasSolidWithin(p,r);
  assert.deepEqual(candidate.nearestEvidence(new THREE.Vector3(10000,10000,10000),.01),
   reference.nearestEvidence(new THREE.Vector3(10000,10000,10000),.01));
  assert.deepEqual(candidate.sharedEvidence(),saved);
 }
 const p=new THREE.Vector3(.2,-3,.1);
 object.geometry.attributes.position.setY(0,-40);object.geometry.attributes.position.needsUpdate=true;parent.position.y+=2;
 const changed=create({sources:[parent]}),changedFlat=flat({sources:[parent]});
 booleanParity(changed,changedFlat,p,4);
 booleanParity(candidate,reference,p,4);
 object.geometry.setIndex(Array.from({length:object.geometry.attributes.position.count},(_,i)=>i));
 let ix=object.geometry.index;[ix.array[0],ix.array[3]]=[ix.array[3],ix.array[0]];ix.needsUpdate=true;
 const indexed=create({sources:[parent]}),indexedFlat=flat({sources:[parent]});
 booleanParity(indexed,indexedFlat,p,4);
 booleanParity(changed,changedFlat,p,4);
}
// Warm a bucket, then merge an asynchronous collider into that SAME index.
let arrive;
const ready=new Promise(resolve=>{arrive=resolve;});
const terrain=mesh([-20,-100,-20,20,-100,-20,0,-100,20]);terrain.userData.solidAssets={ready};
const initial=mesh([0,10,0,4,10,0,0,10,4]),asyncPoint=new THREE.Vector3(1,0,1);
const asyncCandidate=create({sources:[initial],terrain}),asyncReference=flat({sources:[initial],terrain});
assert.equal(booleanParity(asyncCandidate,asyncReference,asyncPoint,2),false);
const incoming=new THREE.Group();incoming.add(mesh([0,1,0,4,1,0,0,1,4]));arrive(incoming);
await Promise.all([asyncCandidate.assetsReady,asyncReference.assetsReady]);
assert.equal(booleanParity(asyncCandidate,asyncReference,asyncPoint,2),true,'merged bucket invalidates the old cached range bounds');
const inclusive=await load('inclusive'),aabb=await load('aabb'),staleStamp=await load('staleStamp');
assert.equal(inclusive({sources:[boundarySource]}).hasSolidWithin(boundaryPoint,5),true,
 'inclusive mutant wrongly admits the strict distance boundary');
assert.equal(aabb({sources:[boundarySource]}).hasSolidWithin(boundaryPoint,1),true,
 'AABB-only mutant falsely accepts a point outside the triangle but inside its box');
const stale=staleStamp({sources:[boundarySource]});
assert(stale.nearestEvidence(boundaryPoint,6).distance>=0);
assert.equal(stale.hasSolidWithin(boundaryPoint,6),false,'stamp-reuse mutant loses a valid hit after nearest');
// This deterministic positive workload represents the redundant minimum
// search, not native frame latency. Negative queries above retain full proof.
const workload=create({sources:[layers(6000,true)]});
let booleanScans=0,minimumScans=0,booleanExact=0,minimumExact=0;
for(let i=0;i<64;i++){
 const p=new THREE.Vector3(0,-10+i*.13,0);
 reset();assert.equal(workload.hasSolidWithin(p,4),true);booleanScans+=__bucketRegression.booleanScans;booleanExact+=__bucketRegression.booleanExactTests;
 reset();assert(workload.nearestEvidence(p,4).distance>=0);minimumScans+=__bucketRegression.scans;minimumExact+=__bucketRegression.nearestExactTests;
}
assert.equal(booleanExact,64,'each positive workload query proves one actual triangle hit');
assert(booleanExact<minimumExact&&booleanScans<minimumScans,'positive Boolean work actually exits before reducing the complete minimum');
assert(source.includes('return hasSolidWithin(surfaceCenter, r);'),'only the existing standing predicate uses Boolean discovery');
console.log(JSON.stringify({passed:true,queries,orderedScans,flatScans,reduction:1-orderedScans/flatScans,orderMutantKilled:true,
 booleanQueries,responseEvidencePreserved:true,inclusiveMutantKilled:true,aabbOnlyMutantKilled:true,stampReuseMutantKilled:true,
 positiveWorkload:{queries:64,booleanScans,minimumScans,booleanExact,minimumExact},nativePerformanceAcceptance:false}));

{
// Exercise the actual source-triangle endpoint proof, not just nearest-point
// discovery. Only this test exposes its closure; production has no new API.
async function contactFactory(mode='ordered'){
 let code=source;
 const begin=code.indexOf('              const bucket = grid.get(key(x,z));',code.indexOf('    const testActualContact ='));
 const body=code.indexOf('                  if (!spendNarrowphase()) return true;',begin);
 assert(begin>=0&&body>begin);
 if(mode==='flat'){
  code=code.slice(0,begin)+'              for (const t of grid.get(key(x,z)) ?? []) {\n'+code.slice(body);
  const close='                }\n              }\n            }\n      }\n      narrowphase.discharged++;';
  assert(code.includes(close));code=code.replace(close,'              }\n            }\n      }\n      narrowphase.discharged++;');
 }else if(mode==='skip-overlap'){
  code=code.replace('if (bounds && (bounds[0]>maxX','if (bounds && (true || bounds[0]>maxX');
 }else if(mode==='inclusive-contact'){
  code=code.replace('bounds[3]<minX ||','bounds[3]<=minX ||');
 }else if(mode==='uncharged-range'){
  code=code.replace('if (nodes && !spendNarrowphase()) return true;','/* uncharged mutant */');
 }else if(mode==='skip-cold'){
  code=code.replace('const nodes = bucketBounds.get(bucket);','const nodes = bucketBounds.get(bucket); if (!nodes) continue;');
 }
 const hook='    const actualContact = s => {';
 assert(code.includes(hook));
 code=code.replace(hook,'    if (globalThis.__orderedContactProbe) globalThis.__orderedContactProbe({testActualContact,narrowphase,offset});\n'+hook);
 code=code.replace('  const nodes = [];\n  const build =','  const nodes = []; globalThis.__contactBuilds++;\n  const build =');
 code=code.replace('narrowphase.pairs++;','narrowphase.pairs++; globalThis.__contactTrace.push([solidTriangle.a.toArray(),solidTriangle.b.toArray(),solidTriangle.c.toArray()]);');
 code=code.replace("from 'three'",`from '${three}'`).replace("from './triangle-contact.js'",`from '${new URL('../src/world/triangle-contact.js',import.meta.url)}'`);
 return (await import('data:text/javascript;base64,'+Buffer.from(code+`\n// contact${serial++}`).toString('base64'))).createCollision;
}
const exactMesh=points=>{
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(new Float64Array(points.flat()),3));
 const object=new THREE.Mesh(geometry);object.updateMatrixWorld(true);return object;
};
function contactHarness(factory,objects,terrain=null){
 globalThis.__contactBuilds=0;
 const collision=factory({sources:objects,terrain});
 return {collision,query(actor,{budget=65536,warm=true,host=null,sourceRange={start:0,end:3}}={}){
  actor.updateMatrixWorld(true);
  const vertex=new THREE.Vector3().fromBufferAttribute(actor.geometry.attributes.position,0).applyMatrix4(actor.matrixWorld);
  if(warm)collision.nearest(vertex,.2);
  const position=host?.clone()??vertex.clone(),group=new THREE.Group();
  group.position.copy(position);group.add(new THREE.Mesh(new THREE.BoxGeometry(.01,.01,.01)));
  const flight={position,perched:true,speed:0,verticalSpeed:0,state:{position,altitude:position.y}};
  const stop={},result={};globalThis.__contactTrace=[];
  globalThis.__orderedContactProbe=api=>{
   Object.assign(api.narrowphase,{work:0,pairs:0,discharged:0,exhausted:false,budget});api.offset.set(0,0,0);
   const builds=globalThis.__contactBuilds;
   result.contact=api.testActualContact({mesh:actor,source:sourceRange});
   Object.assign(result,api.narrowphase);result.trace=globalThis.__contactTrace;
   result.contactBuilds=globalThis.__contactBuilds-builds;throw stop;
  };
  try{collision.protectObject(group,flight);}catch(e){if(e!==stop)throw e;}finally{delete globalThis.__orderedContactProbe;}
  assert.equal(typeof result.contact,'boolean','host must reach the production endpoint proof');
  return result;
 }};
}
const contactOrdered=await contactFactory(),contactFlat=await contactFactory('flat');
const rejects=layers(2048,false),clearActor=exactMesh([[2,80,2],[3,80,2],[2,80,3]]);
// Keep the root host near the registered surfaces; the queried actor itself
// deliberately lies above the full same-XZ bucket.
const host=new THREE.Vector3(2,40,2);
const rejectA=contactHarness(contactOrdered,[rejects]),rejectB=contactHarness(contactFlat,[rejects]);
const clearA=rejectA.query(clearActor,{host}),clearB=rejectB.query(clearActor,{host});
assert(!clearA.contact&&!clearB.contact&&!clearA.exhausted&&!clearB.exhausted);
assert.deepEqual(clearA.trace,clearB.trace);assert(clearA.work<clearB.work*.01);
assert.equal(clearA.contactBuilds,0,'endpoint range rejection must not construct an uncharged hierarchy');
const unresolvedB=rejectB.query(clearActor,{host,budget:128}),clearBounded=rejectA.query(clearActor,{host,budget:128});
assert(unresolvedB.contact&&unresolvedB.exhausted);
assert(!clearBounded.contact&&!clearBounded.exhausted);
const noBudget=rejectA.query(clearActor,{host,budget:1});
assert(noBudget.contact&&noBudget.exhausted,'unresolved charged work remains conservative');

const wall=exactMesh([[0,0,0],[0,2,0],[0,0,2]]);
const skinActor=exactMesh([[.03,.4,.4],[.03,.6,.4],[.03,.4,.6]]);
const skinA=contactHarness(contactOrdered,[wall]),skinB=contactHarness(contactFlat,[wall]);
const skinHit=skinA.query(skinActor),skinReference=skinB.query(skinActor);
assert(skinHit.contact&&skinReference.contact,'inclusive skin contact survives strict range rejection');
assert.deepEqual(skinHit.trace,skinReference.trace);
const changes=[];
for(const x of [-.1,0,.03,.1]){
 const actor=exactMesh([[x,.4,.4],[x,.6,.4],[x,.4,.6]]);
 const a=skinA.query(actor),b=skinB.query(actor);
 assert.equal(a.contact,b.contact);assert.deepEqual(a.trace,b.trace);changes.push(a.contact);
}
assert.deepEqual(changes,[false,true,true,false],'real crossing endpoints remain contacts, not AABB-only guesses');
const turnActor=exactMesh([[-.2,.4,-.4],[-.2,.6,.4],[-.2,.4,.6]]);
assert(!skinA.query(turnActor).contact);
turnActor.rotation.y=Math.PI/2;
assert(skinA.query(turnActor).contact&&skinB.query(turnActor).contact,'turning geometry through the wall retains its real hit');
turnActor.rotation.y=0;
turnActor.geometry.attributes.position.setX(0,.2);turnActor.geometry.attributes.position.needsUpdate=true;
const deformedA=skinA.query(turnActor),deformedB=skinB.query(turnActor);
assert(deformedA.contact&&deformedB.contact,'local deformation through the surface cannot inherit an old clear proof');
assert.deepEqual(deformedA.trace,deformedB.trace);
const multiple=exactMesh([[.2,.4,.4],[.2,.6,.4],[.2,.4,.6],[.03,.4,.4],[.03,.6,.4],[.03,.4,.6]]);
for(const sourceRange of [{start:0,end:6},{faces:[0,3]}]){
 const a=skinA.query(multiple,{sourceRange}),b=skinB.query(multiple,{sourceRange});
 assert(a.contact&&b.contact);assert.deepEqual(a.trace,b.trace,'range and explicit-face sources retain complete original triangles');
}
const wide=exactMesh([[0,0,0],[18,0,0],[0,0,18]]);
const outsideFace=exactMesh([[10,0,10],[16,0,10],[10,0,16]]);
const duplicateA=contactHarness(contactOrdered,[wide]).query(outsideFace);
const duplicateB=contactHarness(contactFlat,[wide]).query(outsideFace);
assert(!duplicateA.contact&&!duplicateB.contact);
assert.equal(duplicateA.pairs,1,'multiple bucket references retain one exact pair per query stamp');
assert.deepEqual(duplicateA.trace,duplicateB.trace);
const volume=new THREE.Mesh(new THREE.BoxGeometry(4,4,4));
const inner=exactMesh([[0,0,0],[.01,0,0],[0,.01,0]]);
const contained=contactHarness(contactOrdered,[volume]).query(inner);
assert(contained.contact&&contained.pairs===0,'closed containment precedes surface-range rejection');

// No vertex visits the middle cell, so containment/nearest need not have
// warmed its bucket. Its exact hit must retain the original flat scan.
const middle=exactMesh([[8,0,0],[8,2,0],[8,0,2]]);
const spanning=exactMesh([[.5,1,.5],[18.5,1,.5],[.5,1,.51]]);
const coldOptions={warm:false,host:new THREE.Vector3(30,1,0)};
const coldA=contactHarness(contactOrdered,[middle]).query(spanning,coldOptions);
const coldB=contactHarness(contactFlat,[middle]).query(spanning,coldOptions);
assert(coldA.contact&&coldB.contact);assert.deepEqual(coldA.trace,coldB.trace);
assert.equal(coldA.contactBuilds,0,'cold fallback does not build a hierarchy inside the proof');

let deliver;
const pending=new Promise(resolve=>{deliver=resolve;}),asyncTerrain=mesh([-20,-100,-20,20,-100,-20,0,-100,20]);
asyncTerrain.userData.solidAssets={ready:pending};
const asyncA=contactHarness(contactOrdered,[rejects],asyncTerrain),asyncB=contactHarness(contactFlat,[rejects],asyncTerrain);
assert(!asyncA.query(clearActor,{host}).contact);
const incoming=exactMesh([[1,80,1],[4,80,1],[1,80,4]]);deliver(incoming);
await Promise.all([asyncA.collision.assetsReady,asyncB.collision.assetsReady]);
const mergedA=asyncA.query(clearActor,{host}),mergedB=asyncB.query(clearActor,{host});
assert(mergedA.contact&&mergedB.contact);assert.deepEqual(mergedA.trace,mergedB.trace);

const contactMutants=[];
for(const [mode,objects,actor,options,expected]of [
 ['skip-overlap',[wall],skinActor,{},true],
 ['inclusive-contact',[wall],skinActor,{},true],
 ['uncharged-range',[rejects],clearActor,{host,budget:clearA.work-1},true],
 ['skip-cold',[middle],spanning,coldOptions,true],
]){
 const factory=await contactFactory(mode),actual=contactHarness(factory,objects).query(actor,options);
 assert.notEqual(actual.contact,expected,'negative control must falsify contact outcome: '+mode);contactMutants.push(mode);
}
assert(rejectA.query(clearActor,{host,budget:clearA.work-1}).contact,'an underfunded clear proof must remain unresolved');
console.log(JSON.stringify({contactRangesPassed:true,clear:{orderedWork:clearA.work,flatWork:clearB.work},
 chargedNodeExhaustion:true,trueSkinContact:true,exactPredicateOrder:true,embedded:true,
 crossingEndpoints:true,turnAndDeformation:true,completeSourceScopes:true,duplicateStamps:true,
 coldFallback:true,asyncMerge:true,contactMutantsKilled:contactMutants,
 noAdditionalEndpointHierarchyBuilds:true,nativeAcceptance:false}));
}
