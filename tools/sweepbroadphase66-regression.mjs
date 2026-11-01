import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import * as T from 'three';
const root=new URL('../',import.meta.url).pathname,fixture=resolve(process.argv[2]),out=resolve(process.argv[3]);
const base='101bbcdabfe3f5961cc5eefc399dd9ee5d603eef';
const currentSource=readFileSync(resolve(root,'src/world/collision.js'),'utf8');
const oldSource=execFileSync('git',['-C',root,'show',`${base}:src/world/collision.js`],{encoding:'utf8'});
async function load(source,expose=false){
 source=source.replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`);
 for(const name of ['nearest','insideAbove','contactFraction','supportSweepFraction','sweepMayHit'])
  source=source.replace(new RegExp(`(const ${name} = \\([^\\n]*\\) => \\{)`),
   `$1 globalThis.__counts[${JSON.stringify(name)}]=(globalThis.__counts[${JSON.stringify(name)}]??0)+1;`);
 if(expose)source=source.replace('    inspectTriangleCovers:',
  '    probe: contactFraction, correctionProbe: signedTangentCorrection,\n    inspectTriangleCovers:');
 return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).createCollision;
}
const before=await load(oldSource,true),after=await load(currentSource,true);
const game=JSON.parse(readFileSync(resolve(fixture,'game.json')));
function run(create,pose,enabled=true,owned=false){
 globalThis.__counts={};
 const solid=new T.Mesh(new T.BufferGeometry());
 solid.geometry.setAttribute('position',new T.Float32BufferAttribute(game.setup.triangles.flatMap(s=>
  [[0,1,2],[0,2,3]].flatMap(ids=>ids.flatMap(i=>s.corners[i]))),3));
 const group=new T.Group();group.position.fromArray(pose.root);
 for(const m of pose.meshes){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(m.position,3));if(m.index)g.setIndex(m.index);
  const mesh=new T.Mesh(g);mesh.name=m.name;mesh.matrixAutoUpdate=false;
  mesh.matrix.fromArray(m.matrix).premultiply(new T.Matrix4().makeTranslation(...pose.root.map(v=>-v)));group.add(mesh);
 }
 const f={position:group.position.clone(),arrivalRevision:0,state:{},targetAlt:128,
  verticalSpeed:0,speed:13,pitch:0,heading:pose.heading,finiteSupportLanding:true,
  perched:owned?pose.perched:false};
 const c=create({sources:[solid],geometricCoverRefinement:enabled}),owners=[];
 function own(name,fn){globalThis.__counts={};const start=performance.now(),value=fn();
  owners.push({name,counts:{...globalThis.__counts},ms:performance.now()-start});return value;}
 own('posedcover-initial',()=>{c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
  f.position.fromArray(pose.root);group.position.copy(f.position);c.beginStep(f);c.protectObject(group,f);
  c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
  if(owned){c.useExactLimbSupport(f);c.protectObject(group,f);}});
 const rows=[];
 for(const move of [[.002,.01,.15],[0,-.025,.1],[0,.01,.15],[.002,.01,.15]]){
  c.beginStep(f);f.position.add(new T.Vector3(...move));
  const response=own('root',()=>c.resolve(f,1/120));
  const sweep=own('validation',()=>c.inspectRootSweep(f,f.position));
  rows.push({root:f.position.toArray(),response,blockers:sweep.blockers,covers:sweep.covers});
  group.position.copy(f.position);
  if(rows.length===3)group.children[0].matrix.elements[13]+=.1;
  own('posedcover-proposal',()=>c.protectObject(group,f));
 }
 return {rows,owners};
}
const poses=readdirSync(fixture).filter(p=>/^0[567].*-pose.json$/.test(p));
assert(poses.includes('05-second-approach-pose.json'));
const results=[];
for(const name of poses){
 const bytes=readFileSync(resolve(fixture,name)),pose=JSON.parse(bytes);
 const old=run(before,pose),current=run(after,pose);
 assert.deepEqual(current.rows,old.rows,name);
 assert.deepEqual(run(after,pose,false).rows,run(before,pose,false).rows,'default OFF');
 const entries=run=>run.owners.reduce((n,o)=>n+Object.values(o.counts).reduce((a,b)=>a+b,0),0);
 const narrow=run=>run.owners.reduce((n,o)=>n+(o.counts.supportSweepFraction??0),0);
 assert(narrow(current)<narrow(old),'redundant narrowphase entries must decrease');
 const ownedOld=run(before,pose,true,true),ownedCurrent=run(after,pose,true,true);
 assert.deepEqual(ownedCurrent.rows,ownedOld.rows,'retained perched state and reconstructed registered support');
 assert.deepEqual(run(after,pose,false,true).rows,run(before,pose,false,true).rows,'owned default OFF');
 results.push({name,sha256:createHash('sha256').update(bytes).digest('hex'),
  triangles:pose.meshes.reduce((n,m)=>n+(m.index?.length??m.position.length/3)/3,0),
  entriesBefore:entries(old),entriesAfter:entries(current),old,current,ownedOld,ownedCurrent});
}
// Exercise the original narrowphase directly, including changing radius,
// signed finite supports, closed containment and exact near-boundary sweeps.
function probes(create){
 globalThis.__counts={};
 const floor=new T.Mesh(new T.PlaneGeometry(8,8));floor.rotation.x=-Math.PI/2;
 const roof=new T.Mesh(new T.PlaneGeometry(2,2));roof.rotation.x=-Math.PI/2;roof.position.set(0,.3,0);
 const slope=roof.clone();slope.position.x=-2;slope.rotation.x+=.4;
 const box=new T.Mesh(new T.BoxGeometry(1,1,1));box.position.set(4,1,0);
 const c=create({sources:[floor,roof,slope,box],geometricCoverRefinement:true});
 const support=new T.Plane(new T.Vector3(0,1,0),0),rows=[];
 for(const x of [-4.000001,-1.101001,-1.1,-1.099999,0,1.099999,1.1,1.101001,4,5.1,24])
  for(const y of [-.1,.100999,.101001,.25,.401001,1,5])
   for(const dy of [-.15,0,.15])for(const owned of [null,support])for(const upward of [false,true]){
    const trace={},a=new T.Vector3(x,y,0),b=a.clone().add(new T.Vector3(.2,dy,.01));
    rows.push({fraction:c.probe(a,b,.1,.12,owned,upward,trace,support),hit:trace.hit,
     correction:c.correctionProbe(a,b,.1,.12,support),
     directedCorrection:c.correctionProbe(a,b,.1,.12,support,new T.Vector3(0,0,-1))});
   }
 return rows;
}
const oracle=probes(before);assert.deepEqual(probes(after),oracle);
const mutant=await load(currentSource.replace('!sweepMayHit(a, b, r, endRadius, support, signedSupport, upwardOnly)',
 'sweepMayHit(a, b, r, endRadius, support, signedSupport, upwardOnly)'),true);
assert.notDeepEqual(probes(mutant),oracle,'unsafe broadphase negative must fail');
const result={passed:true,base,fixture,scope:'Retained actual 79088-triangle poses, reconstructed subdivision histories; not persistent full-route proof',
 oldPremise:'Memoizing repeated root intents alone would close the real-game budget.',
 owners:['root resolve','posed cover proposal and rollback','independent sweep validation'],
 sourceSha256:createHash('sha256').update(currentSource).digest('hex'),
 defaultOffParity:true,nearBoundaryCases:oracle.length,unsafeRejectionNegativeKilled:true,results};
writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify({passed:true,poses:poses.length,nearBoundaryCases:oracle.length,out}));
