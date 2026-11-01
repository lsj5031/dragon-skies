import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const dir=resolve(process.argv[2]),report=JSON.parse(readFileSync(resolve(dir,'game.json')));
const hash=b=>createHash('sha256').update(b).digest('hex');
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>a.map(v=>v/Math.hypot(...a));
const transform=(p,m,dy)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],
 m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13]+dy,m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const surfaces=report.setup.triangles.flatMap(s=>[[0,1,2],[0,2,3]].map(ids=>{
 const ps=ids.map(i=>s.corners[i]),u=unit(sub(ps[1],ps[0])),n=unit(cross(sub(ps[1],ps[0]),sub(ps[2],ps[0])));
 if(n[1]<0)for(let i=0;i<3;i++)n[i]*=-1;
 const v=cross(n,u),point=p=>{const d=sub(p,ps[0]);return [dot(d,u),dot(d,v),dot(d,n)];};
 const footprint=ps.map(point),edge=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 const sign=Math.sign(edge(footprint[0],footprint[1],footprint[2]));
 return {point,footprint,edge,sign};
}));
function checkPose(pose,dy=0){
 let triangles=0,minimum=Infinity,worst=null,covered=0;
 const paws=Array.from({length:4},()=>({minimum:Infinity,covered:0}));
 for(const mesh of pose.meshes){
  const positions=[];for(let i=0;i<mesh.position.length;i+=3)positions.push(transform(mesh.position.slice(i,i+3),mesh.matrix,dy));
  const idx=mesh.index??Array.from({length:positions.length},(_,i)=>i),paw=/^(?:toe|footclaw)(\d)/.exec(mesh.name);
  for(let i=0;i<idx.length;i+=3){triangles++;
   for(const s of surfaces){
    let poly=[0,1,2].map(k=>s.point(positions[idx[i+k]]));
    for(let e=0;e<3&&poly.length;e++){
     const a=s.footprint[e],b=s.footprint[(e+1)%3],next=[];
     for(let j=0;j<poly.length;j++){
      const p=poly[j],q=poly[(j+1)%poly.length],dp=s.sign*s.edge(a,b,p),dq=s.sign*s.edge(a,b,q);
      if(dp>=0)next.push(p);
      if((dp<0&&dq>0)||(dp>0&&dq<0)){const t=dp/(dp-dq);next.push(p.map((v,k)=>v+(q[k]-v)*t));}
     }poly=next;
    }
    if(!poly.length)continue;covered++;const lo=Math.min(...poly.map(p=>p[2]));
    if(lo<minimum){minimum=lo;worst={mesh:mesh.name,triangle:i/3,minimum:lo};}
    if(paw){paws[+paw[1]].covered++;paws[+paw[1]].minimum=Math.min(paws[+paw[1]].minimum,lo);}
   }
  }
 }
 return {triangles,minimum,worst,covered,paws,clear:minimum>=-1e-7,
  allInBand:paws.every(p=>p.covered&&p.minimum>=0&&p.minimum<=.03)};
}
const result={status:'RUNNING',failures:[],method:'Independent actor triangle clipping against each actual Float32 support triangle, not collision covers or the rectangle oracle',poses:[],images:[]};
for(const capture of report.captures){
 const bytes=readFileSync(capture.path);assert.equal(hash(bytes),capture.sha256);
 assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
 result.images.push({name:capture.name,sha256:capture.sha256,width:1600,height:900});
 const pose=JSON.parse(readFileSync(resolve(dir,capture.name+'-pose.json'))),check=checkPose(pose);
 assert.equal(check.triangles,79088);assert(check.clear);assert.equal(pose.meshes.length,70);
 assert.equal(pose.physical.hidden,0);
 if(check.covered)assert(Math.abs(check.minimum-pose.physical.minimum)<1e-7);
 if(report.sequence&&['01-natural-red','02-sustained','06-second-settle','07-second-sustained'].includes(capture.name))
  assert(check.allInBand,`all four independent clipped paw minima in unchanged0–30mm band: ${capture.name}`);
 if(report.sequence&&capture.name==='09-outside'){
  if(check.covered!==0)result.failures.push('09-outside: complete finite footprint must be zero');
  if(check.allInBand!==false)result.failures.push('09-outside: outside cannot receive contact');
 }
 const negative=capture.name==='02-sustained'?checkPose(pose,-.5):null;
 if(negative)assert(!negative.clear,'actual lowered complete geometry must be red');
 result.poses.push({name:capture.name,...check,negative});
}
const provenance=JSON.parse(readFileSync(resolve(dir,'provenance.json')));
result.sourceChecks=Object.entries(provenance.files).map(([p,expected])=>{
 const actual=hash(readFileSync(new URL('../'+p,import.meta.url)));assert.equal(actual,expected,p);return p;});
result.gameStatus=report.status;result.status=result.failures.length?'FAIL':'PASS';
if(report.sequence){
 assert(Math.abs(report.headingChange)>.01,'original turning threshold, never weakened');
 const observed=report.observations;
 assert.equal(report.segments.reduce((s,r)=>s+r.steps,0),observed.length);
 assert.equal(report.captures.length,11);
 for(const segment of report.segments){
  const rows=observed.filter(r=>r.phase===segment.phase);
  assert.equal(segment.steps,rows.length);
  assert.equal(segment.rejectedProposals,rows.filter(r=>r.envelope.poseRejected).length);
  assert.equal(segment.unrejectedProposals,rows.filter(r=>!r.envelope.poseRejected).length);
  assert.equal(segment.proposedWingSignatures,new Set(rows.map(r=>JSON.stringify(r.proposal.wing))).size);
  assert.equal(segment.presentedWingSignatures,new Set(rows.map(r=>JSON.stringify(r.wing))).size);
  assert.equal(segment.changedProposalPresentations,rows.filter(r=>JSON.stringify(r.proposal.wing)!==JSON.stringify(r.wing)).length);
  assert.equal(segment.movingSteps,rows.slice(1).filter((r,i)=>Math.hypot(...r.root.map((v,k)=>v-rows[i].root[k]))>1e-8).length);
 }
 assert(observed.some(r=>r.envelope.poseRejected),'rejection is still active');
 assert(report.segments.find(r=>r.phase==='turn').movingSteps>0);
 assert(report.segments.find(r=>r.phase==='outside').movingSteps>0);
 result.sequence={steps:observed.length,rejectedProposals:observed.filter(r=>r.envelope.poseRejected).length,
  phases:report.segments,scope:'discrete complete triangle captures; per-step membrane-coordinate fingerprints, not continuous swept mesh proof'};
}
writeFileSync(resolve(dir,'verification.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({status:result.status,gameStatus:report.status,poses:result.poses.length,images:result.images.length,files:result.sourceChecks.length}));
if(result.status==='FAIL')process.exitCode=1;
