import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
const source=readFileSync(new URL('../src/world/collision.js',import.meta.url),'utf8');
async function load(mutant=false,text=source){
 let code=text.replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replace('    inspectTriangleCovers:', `    ${text.includes('const coverHierarchy =')?'treeProbe:coverHierarchy, candidatesProbe:coverCandidates,':''}
    contactProbe:contactFraction, correctionProbe:signedTangentCorrection,
    nearestProbe:nearest, insideProbe:insideAbove,
    inspectTriangleCovers:`);
 if(mutant){
  const original=code;
  code=code.replace('if (!mayHit(node)) continue;', 'if (true) continue;');
  assert.notEqual(code,original,'disjoint mutant must alter the current traversal');
 }
 return (await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).createCollision;
}
function run(create){
 const floor=new T.Mesh(new T.PlaneGeometry(8,8));floor.rotation.x=-Math.PI/2;
 const roof=floor.clone();roof.geometry=new T.PlaneGeometry(2,2);roof.position.y=.3;
 const slope=roof.clone();slope.position.x=-2;slope.rotation.x+=.4;
 const box=new T.Mesh(new T.BoxGeometry(1,1,1));box.position.set(4,1,0);
 const c=create({sources:[floor,roof,slope,box],geometricCoverRefinement:true});
 const support=new T.Plane(new T.Vector3(0,1,0),0);
 let comparisons=0,skipped=0,mismatches=0;
 for(const posed of [false,true])for(const owned of [false,true])
  for(const x of [-24,-4.102001,-1.102001,-1.099999,0,1.099999,1.102001,4,24])
   for(const y of [-.1,.100999,.101001,.25,.401001,1,8]){
    const root={},branches=Array.from({length:8},()=>({parent:root})),saved={};
    const covers=Array.from({length:128},(_,i)=>({
     source:{parent:branches[Math.floor(i/16)]},saved,
     center:new T.Vector3(x+(i%4)*.000001,y,i<64?0:12),r:.08+(i%3)*.02,
     previous:{center:new T.Vector3(x,y-.01,i<64?0:12),r:.1},
     support:owned&&i<64?support:null,
    }));
    const tree=c.treeProbe(covers,posed);
    for(const move of [new T.Vector3(.2,-.15,.01),new T.Vector3(-.2,.15,0),new T.Vector3()]){
     const selected=[...c.candidatesProbe(tree,move,support)];
     assert.deepEqual(selected,[...selected].sort((a,b)=>a-b),'original leaf order');
     const indices=new Set(selected);
     for(let i=0;i<covers.length;i++){
      const s=covers[i],old=posed?s.previous:s,b=s.center.clone().add(move);
      const fraction=c.contactProbe(old.center,b,old.r,s.r,s.support,false,null,support);
      const correction=c.correctionProbe(old.center,b,old.r,s.r,support);
      const directed=c.correctionProbe(old.center,b,old.r,s.r,support,new T.Vector3(1,0,0));
      if(!indices.has(i)){
       skipped++;if(fraction!==1||correction!==null||directed!==null||
        c.nearestProbe(b,s.r+.002,s.support)>=0||c.insideProbe(b))mismatches++;
      }
      comparisons++;
     }
    }
   }
 return {comparisons,skipped,mismatches};
}
const actual=run(await load());assert.equal(actual.mismatches,0);assert(actual.skipped>0);
const negative=run(await load(true));assert(negative.mismatches>0);
// Retain one actor and its permanent subdivision history through proposals,
// rejected animation rollback, support release/rebinding and repeated intents.
function persistent(create,enabled=true){
 const floor=new T.Mesh(new T.PlaneGeometry(16,16));floor.rotation.x=-Math.PI/2;
 const roof=new T.Mesh(new T.PlaneGeometry(2,2));roof.rotation.x=-Math.PI/2;roof.position.set(0,.3,1);
 const wall=new T.Mesh(new T.PlaneGeometry(8,8));wall.rotation.y=Math.PI/2;wall.position.x=.6;
 const group=new T.Group();group.position.set(0,.1,0);
 for(const [name,dy] of [['body',.2],['toe0',0]]){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-.1,dy,0,.1,dy,0,0,dy,.1],3));
  const mesh=new T.Mesh(g);mesh.name=name;group.add(mesh);
 }
 const f={position:group.position.clone(),state:{},arrivalRevision:0,targetAlt:1,
  verticalSpeed:0,speed:1,pitch:0,heading:0,finiteSupportLanding:true,perched:true};
 const c=create({sources:[floor,roof,wall],geometricCoverRefinement:enabled});
 c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
 f.position.set(0,.1,0);group.position.copy(f.position);
 c.beginStep(f);c.protectObject(group,f);c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);
 let release=c.useExactLimbSupport(f);
 const rows=[];
 const stable=value=>JSON.parse(JSON.stringify(value,(k,v)=>
  ['ms','buildMs','solveMs','snapshotMs','transactionMs'].includes(k)?undefined:v));
 for(let i=0;i<64;i++){
  if(i===20){release();release=null;}
  if(i===28)release=c.useExactLimbSupport(f);
  c.beginStep(f);f.position.add(new T.Vector3(.001,.002,i<32?.02:-.02));
  const response=c.resolve(f,1/120);group.position.copy(f.position);
  c.beginPose({flight:f,group});
  const p=group.children[0].geometry.attributes.position;
  for(let j=0;j<p.count;j++){
   p.setY(j,.2+.01*Math.sin(i));
   p.setX(j,[-.1,.1,0][j]+(i%5===0?2:0));
  }
  p.needsUpdate=true;
  const envelope=c.protectObject(group,f);
  rows.push(stable({root:f.position.toArray(),response,envelope,
   covers:c.inspectTriangleCovers(f),sweep:c.inspectRootSweep(f,f.position)}));
 }
 release?.();return rows;
}
const base='820982495235fc10c745e5643b43d5c196c25349';
const before=await load(false,execFileSync('git',['-C',new URL('../',import.meta.url).pathname,
 'show',`${base}:src/world/collision.js`],{encoding:'utf8'}));
const current=await load();
const persistentRows=persistent(current);
assert.deepEqual(persistentRows,persistent(before),'complete persistent actor/history equality');
assert.deepEqual(persistent(current,false),persistent(before,false),'persistent default-OFF equality');
assert(persistentRows.some(r=>r.envelope.poseRejected),'persistent rollback remains exercised');
const result={passed:true,...actual,unsafeDisjointMutantKilled:true,negativeMismatches:negative.mismatches,
 persistentSteps:persistentRows.length,defaultOffPersistentParity:true,base,
 scope:'Exact existing ancestry traversal, 128 leaves per history, mixed support owners, changing endpoint radii, motion, signed finite prisms, closed containment, original order'};
writeFileSync(resolve(process.argv[2]),JSON.stringify(result,null,2));console.log(result);
