// CPU-only: node tools/fullrig-interval-regression.mjs OUTPUT_DIR ORIGINAL_CONSECUTIVE_DIR [--require-continuous-clearance]
// One recorded lowFPS interval. Real controller/mesh samples, not a continuous certificate.
import {registerHooks} from 'node:module';
const body=String.raw` const dt=1/20,baseline=JSON.parse(readFileSync(process.argv[3]+'/consecutive-recovery.json','utf8')).cases.lowfps;
 const worldDigest=()=>{const digest=createHash('sha256');for(const g of [marks.group,rocks.mesh,map.coast.group,map.terrain]){
  g.updateMatrixWorld(true);g.traverse(n=>{if(!n.isMesh)return;digest.update(n.name+JSON.stringify(n.matrixWorld.elements));
   for(const a of [n.geometry.attributes.position,n.geometry.index])if(a)digest.update(bytes(a.array??a.data.array));});
 }return digest.digest('hex');};
 const fixedWorld=worldDigest();
 const stable=r=>Object.fromEntries(Object.entries(r).filter(([k])=>!['ms','buildMs','solveMs'].includes(k)));
 const prepare=()=>{const a=embedded(),f=a.flight;f.input.manual=true;f.input.turn=1;f.turnRate=.6;f.speed=60;
  collision.beginStep(f);a.update(dt,{captureEvaluation:true});const recovery=collision.protectObject(a.group,f);
  assert.equal(vertexContainment(a),0,'Selected interval must start with actually recovered full mesh');
  assert.equal(hash(actorTriangles(a.group)),baseline.ticks[0].worldSha256,'Exact recorded lowFPS start');
  assert.deepEqual(stable(recovery),baseline.ticks[0].response,'Exact original recovery response');
  f.input=Object.freeze({...f.input});return a;};
 function clearance(buffer){
  const tri=new T.Triangle(),box=new T.Box3();let upper=.25,lower=.25,found=false,witness=null,checks=0;
  for(let at=0;at<buffer.length;at+=9){
   [tri.a,tri.b,tri.c].forEach((v,i)=>v.fromArray(buffer,at+i*3));
   box.setFromPoints([tri.a,tri.b,tri.c]).expandByScalar(upper);
   assert(bound.containsBox(box),'World oracle bound also contains entire clearance search');
   const seen=new Set();
   for(let x=Math.floor(box.min.x/size);x<=Math.floor(box.max.x/size);x++)for(let z=Math.floor(box.min.z/size);z<=Math.floor(box.max.z/size);z++)
    for(const s of cells.get(key(x,z))??[]){
     if(seen.has(s.id))continue;seen.add(s.id);if(!box.intersectsBox(s.box))continue;checks++;
     if(!trianglesWithinSkin(tri,s.tri,upper))continue;
     let lo=0,hi=upper;
     for(let k=0;k<28;k++){const mid=(lo+hi)/2;if(trianglesWithinSkin(tri,s.tri,mid))hi=mid;else lo=mid;}
     lower=Math.min(lower,lo);upper=hi;found=true;
     witness={actorTriangle:at/9,solidMesh:s.mesh,solidTriangle:s.index,
      actor:[tri.a,tri.b,tri.c].map(v=>v.toArray()),solid:[s.tri.a,s.tri.b,s.tri.c].map(v=>v.toArray())};
    }
  }return {lowerBound:lower,upperBound:found?upper:null,searchRadius:.25,checks,witness};
 }
 const records=[];let canonicalInput=null;
 for(let i=0;i<=32;i++){
  const a=prepare(),f=a.flight,fraction=i/32;
  canonicalInput??=f.input;assert.deepEqual(f.input,canonicalInput,'Immutable original input at every independent sample');
  collision.beginStep(f);if(i)a.update(dt*fraction,{captureEvaluation:true});
  assert.deepEqual(f.input,canonicalInput);
  const buffer=actorTriangles(a.group),oracle=intersections(buffer),contained=vertexContainment(a);
  const endpoint=a.captureEvaluation(),evaluated=endpoint.evaluate().worldTriangles;
  assert.equal(Buffer.compare(bytes(buffer),bytes(evaluated)),0,'Posed evaluator equals actual full mesh at '+fraction);
  const transforms=[];a.group.traverse(n=>transforms.push({name:n.name,type:n.type,position:n.position.toArray(),
   quaternion:n.quaternion.toArray(),scale:n.scale.toArray(),matrixWorld:n.matrixWorld.elements.slice()}));
  const row={fraction,elapsed:dt*fraction,time:f.t,position:f.position.toArray(),quaternion:f.quaternion.toArray(),
   controls:{...f.controls},input:f.input,contained,oracle,clearance:clearance(buffer),worldSha256:hash(buffer),transforms};
  if(i===0)assert.equal(row.worldSha256,baseline.ticks[0].worldSha256);
  if(i===32){const response=collision.protectObject(a.group,f);row.endpointResponse=stable(response);
   assert.equal(response.pushes,0);assert.equal(hash(actorTriangles(a.group)),baseline.ticks[1].worldSha256,'Exact original accepted interval end');
   assert.deepEqual(row.endpointResponse,baseline.ticks[1].response);}
  if(row.clearance.witness){
   const w=row.clearance.witness,m=endpoint.metadata.meshes.find(m=>w.actorTriangle>=m.firstTriangle&&w.actorTriangle<m.firstTriangle+m.triangleCount);
   w.actorMesh=m.name;w.actorLocalTriangle=w.actorTriangle-m.firstTriangle;w.actorMatrixWorld=m.matrixWorld;
  }
  records.push(row);writeFileSync(out+'sample-'+i+'.f64',bytes(buffer));
 }
 const splitActor=prepare(),sf=splitActor.flight;collision.beginStep(sf);splitActor.update(dt/2,{captureEvaluation:true});
 const midpoint=actorTriangles(splitActor.group);assert.equal(hash(midpoint),records[16].worldSha256,'Same actual first half controller update');
 const midpointResponse=stable(collision.protectObject(splitActor.group,sf));
 collision.beginStep(sf);splitActor.update(dt/2,{captureEvaluation:true});
 const splitProposal=actorTriangles(splitActor.group),splitResponse=stable(collision.protectObject(splitActor.group,sf));
 const splitEnd=actorTriangles(splitActor.group),full=readFileSync(out+'sample-32.f64'),fullArray=new Float64Array(full.buffer,full.byteOffset,full.byteLength/8);
 let maxComponentGap=0,maxVertexGap=0,maxIndex=0;
 for(let i=0;i<splitEnd.length;i+=3){const d=Math.hypot(...[0,1,2].map(k=>splitEnd[i+k]-fullArray[i+k]));
  if(d>maxVertexGap){maxVertexGap=d;maxIndex=i/3;}for(let k=0;k<3;k++)maxComponentGap=Math.max(maxComponentGap,Math.abs(splitEnd[i+k]-fullArray[i+k]));}
 writeFileSync(out+'split-end.f64',bytes(splitEnd));
 const split={midpointResponse,splitResponse,proposalSha256:hash(splitProposal),acceptedSha256:hash(splitEnd),
  position:sf.position.toArray(),quaternion:sf.quaternion.toArray(),controls:{...sf.controls},
  maxComponentGap,maxVertexGap,maxVertexIndex:maxIndex,contained:vertexContainment(splitActor),oracle:intersections(splitEnd)};
 assert(maxVertexGap>1e-8,'Actual partition dependence must be measured, not presumed');
 assert.equal(worldDigest(),fixedWorld,'Fixed world geometry and transforms throughout every sample');
 const report={status:'FINITE_REAL_CONTROLLER_FULL_MESH_DIAGNOSTIC_CONTINUOUS_GATE_OPEN',
  interval:'recorded lowFPS tick1 after first accepted recovery',dt,input:canonicalInput,samples:33,actorTriangles:79088,
  registeredSolidTriangles:collision.triCount,oracleWorldTriangles:registered,worldDigest:fixedWorld,records,split,
  sampledPenetratingPoses:records.filter(r=>r.contained||r.oracle.hits).length,
  continuousFullrig:false,CPUstrict:'FAILED',fullrig:'OPEN',nativeGPU:'unknown',CGaccepted:false,
  blockedProductionDependency:'Dragon.update advances flight then mutable pose histories only at supplied dt; captureEvaluation owns endpoint frames, not controller evolution. No authoritative within-tick path or certified motion bound connects these states. U(dt/2) composed with itself differs from U(dt).',
  limitations:['Independent actual single-update prefixes from identical accepted actor state, not vertex/root interpolation',
   'The fraction-zero sample is the accepted mesh; update(0) is deliberately not substituted',
   'Finite zero-skin intersection checks and measured clearance brackets cannot certify unsampled times',
   'Two actual production controller/pose/protect steps demonstrate partition dependence, not a replacement authoritative curve']};
 writeFileSync(out+'fullrig-interval.json',JSON.stringify(report,null,2));
 assert.equal(records[0].oracle.hits,0);assert.equal(records[32].oracle.hits,0);
 console.log('FINITE_FULLRIG_INTERVAL_DIAGNOSTIC',records.length,'samples; penetrating',report.sampledPenetratingPoses,
  'split endpoint gap',maxVertexGap,'CONTINUOUS_GATE_OPEN');
 if(process.argv.includes('--require-continuous-clearance'))assert.fail(
  'BLOCKER: finite full-mesh samples do not certify an authoritative production intra-tick path; split controller updates change the endpoint');`;
registerHooks({load(url,context,next){
 const result=next(url,context);if(!url.endsWith('/tools/consecutive-collision-recovery.mjs'))return result;
 let s=String(result.source),start=s.indexOf(' const reduced='),end=s.indexOf('\n}`;',start);
 if(start<0||end<0)throw Error('Existing consecutive fixture observation block changed');
 s=s.slice(0,start)+body+s.slice(end);
 const sources='[marks.group,rocks.mesh,map.coast.group]';
 if(s.split(sources).length!==2)throw Error('Registered solid oracle source marker changed');
 s=s.replace(sources,'[marks.group,rocks.mesh,map.coast.group,map.terrain]');
 const count="assert.equal(registered,collision.triCount,'All registered rendered solid triangles represented');";
 if(s.split(count).length!==2)throw Error('Complete oracle registration marker changed');
 s=s.replace(count,"assert.equal(registered,collision.triCount+map.terrain.geometry.index.count/3,'All registered solids and rendered terrain represented');");
 return {...result,source:s};
}});
await import('./consecutive-collision-recovery.mjs');
