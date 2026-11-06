import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';

const source=readFileSync(new URL('../src/world/collision.js',import.meta.url),'utf8');
let serial=0;
async function load(mode='ordered'){
 let code=source.replace("from 'three'",`from '${import.meta.resolve('three')}'`)
  .replace("from './triangle-contact.js'",`from '${new URL('../src/world/triangle-contact.js',import.meta.url)}'`);
 code=code.replace('      const t = bucket[i];','      const t = bucket[i]; __counts.buildReferences++;');
 const start=code.indexOf('  const insideAbove ='),end=code.indexOf('\n  const _dir =',start);
 assert(start>=0&&end>start);
 let ray=code.slice(start,end);
 if(mode==='flat'){
  const loop=ray.indexOf('    for (const [grid, size] of localGrids) {');
  const body=ray.indexOf('          if (spend && !spend()) return true; // unresolved');
  const closing='\n        }\n      }\n    }';
  const close=ray.indexOf(closing+'\n    // Nonzero');
  assert(loop>=0&&body>loop&&close>body);
  ray=ray.slice(0,loop)+
   '    for (const [grid, size] of localGrids) for (const t of grid.get(key(Math.floor(p.x / size), Math.floor(p.z / size))) ?? []) {\n'+
   ray.slice(body,close).replace(/^    /gm,'')+'\n    }'+ray.slice(close+closing.length);
  // Keep the exact intersection/winding arithmetic, but restore the original
  // flat cell ownership and count every enumerated source record.
  ray=ray.replace('?? []) {','?? []) {\n      __counts.references++;');
 }else{
  ray=ray.replace('          const t = a[j];','          const t = a[j]; __counts.references++;')
   .replace('        const node = nodes[n];','        const node = nodes[n]; __counts.nodes++;');
 }
 if(mode==='uncharged')ray=ray.replace('        if (spend && !spend()) return true;','        // Uncharged node mutant.');
 code=code.slice(0,start)+ray+code.slice(end);
 const replacements={
  'no-closed':['node.ray ||= !(t[12] < 0 || Math.abs(t[10]) < 1e-10);','node.ray = false;'],
  'left-only':['node.ray = left.ray || right.ray;','node.ray = left.ray;'],
  'upward-only':['node.ray ||= !(t[12] < 0 || Math.abs(t[10]) < 1e-10);','node.ray ||= t[12] >= 0 && t[10] > 0;'],
  'stale-merge':['target.set(k, old ? old.concat(bucket) : bucket);','if (old) old.push(...bucket); else target.set(k, bucket);'],
 };
 if(replacements[mode]){
  const [from,to]=replacements[mode];assert(code.includes(from),mode+' applies');code=code.replace(from,to);
 }
 const api='    insideAbove: (p) => insideAbove(p),';
 assert(code.includes(api));code=code.replace(api,api+`
    budgetedInside: (p,spend) => insideAbove(p,spend),
    hasSolidWithin: (p,r,s=null) => hasSolidWithin(p,r,s),
    nearestEvidence: (p,r,s=null) => {const distance=nearest(p,r,s);return {distance,point:_point.toArray(),normal:_normal.toArray()};},`);
 const counts={references:0,nodes:0,buildReferences:0},key='__solidRayBucket'+serial++;
 globalThis[key]=counts;
 code=`const __counts=globalThis['${key}'];\n`+code;
 const create=(await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).createCollision;
 return {create,counts};
}
const open=(count=80,origin=[0,10,0])=>{
 const p=[];
 for(let i=0;i<count;i++){const [x,y,z]=origin;p.push(x,y+i*.001,z,x+4,y+i*.001,z,x+2,y+i*.001,z+4);}
 return new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3)));
};
const ordered=await load(),flat=await load('flat');
const point=new T.Vector3(21.909133947695103,15.633045028610034,573.3024101125361);
const dense=open(18000,[20,20,572]);
const a=ordered.create({sources:[dense]}),b=flat.create({sources:[dense]});
assert.equal(a.insideAbove(point),false);assert.equal(b.insideAbove(point),false);
assert.equal(ordered.counts.references,0,'an all-open cell owns one cached eligibility rejection, not a source scan');
assert(flat.counts.references>=18000);
const openCounts={ordered:{...ordered.counts},flat:{...flat.counts}};
const built=ordered.counts.buildReferences;
assert.equal(a.insideAbove(point),b.insideAbove(point));
assert.equal(ordered.counts.buildReferences,built,'warm rays do not rebuild immutable eligibility');
assert(built>=18000,'cold static-bound construction is measured, not hidden as zero work');
const warmOpenCounts={ordered:{...ordered.counts},flat:{...flat.counts}};
let queries=4;
for(let i=0;i<60;i++){
 const p=new T.Vector3(20.1+(i%4)*.7,19.95+i*.13,572.2+(i%3)*.6);
 const r=[.0001,.03,.1,4,24,256][i%6];
 assert.deepEqual(a.nearestEvidence(p,r),b.nearestEvidence(p,r));
 assert.equal(a.hasSolidWithin(p,r),b.hasSolidWithin(p,r));
 assert.equal(a.insideAbove(p),b.insideAbove(p));queries+=3;
}
const mixed=()=>{
 const group=new T.Group();group.add(open());
 const box=new T.Mesh(new T.BoxGeometry(4,4,4,4,4,4));box.position.set(2,0,2);group.add(box);
 return group;
};
const inside=new T.Vector3(2,0,2),below=new T.Vector3(2,-3,2);
for(const reverse of [false,true]){
 const group=mixed();
 if(reverse)for(const o of group.children){const ix=o.geometry.index;if(ix){for(let i=0;i<ix.count;i+=3)[ix.array[i],ix.array[i+1]]=[ix.array[i+1],ix.array[i]];ix.needsUpdate=true;}}
 const aa=ordered.create({sources:[group]}),bb=flat.create({sources:[group]});
 for(let x=-.01;x<=4.01;x+=.25)for(const y of [-3,-2-1e-9,-2,0,2,2+1e-9,3]){
  const p=new T.Vector3(x,y,2);
  assert.equal(aa.insideAbove(p),bb.insideAbove(p));queries++;
 }
 assert.equal(aa.insideAbove(inside),true);
 assert.equal(aa.insideAbove(below),false,'both crossing signs cancel below a closed shell');
 let spent=0;assert.equal(aa.budgetedInside(inside,()=>++spent<=1),true,'partial traversal remains unresolved');
}
let spent=0;
assert.equal(a.budgetedInside(point,()=>++spent<=0),true,'even an impossible node must charge finite-budget discovery');
assert.equal(spent,1);
async function asyncArrival(create){
 let arrive;
 const terrain=new T.Mesh(new T.PlaneGeometry(20,20).rotateX(-Math.PI/2));
 terrain.position.y=-20;terrain.userData.solidAssets={ready:new Promise(resolve=>{arrive=resolve;})};
 const initial=open(),api=create({terrain,sources:[initial]});
 assert.equal(api.insideAbove(inside),false,'warm an open-only bucket before arrival');
 const incoming=new T.Mesh(new T.BoxGeometry(4,4,4));incoming.position.set(2,0,2);
 arrive(incoming);await api.assetsReady;
 assert.equal(api.insideAbove(inside),true,'async merge gets fresh eligibility bounds');
}
await asyncArrival(ordered.create);
const shell=new T.Mesh(new T.BoxGeometry(4,4,4));
function embedded(create){
 const api=create({sources:[shell]}),group=new T.Group();
 group.add(new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([0,0,0,.001,0,0,0,0,.001],3))));
 const f={position:new T.Vector3(.5,0,0),speed:0,verticalSpeed:0,targetAlt:0,state:{}};
 api.beginStep(f);const response=api.protectObject(group,f);
 const stable=Object.fromEntries(Object.entries(response).filter(([k])=>!['ms','buildMs','solveMs'].includes(k)));
 return {response:stable,root:f.position.toArray()};
}
const embeddedResult=embedded(ordered.create);
assert.deepEqual(embeddedResult,embedded(flat.create),'embedded recovery retains production correction and flags');
assert(embeddedResult.response.pushes>0);
const killed=[];
for(const mode of ['no-closed','left-only','upward-only','uncharged','stale-merge']){
 const mutant=await load(mode);let failed=false;
 try{
  if(mode==='stale-merge')await asyncArrival(mutant.create);
  else if(mode==='uncharged'){
   const api=mutant.create({sources:[open()]});
   assert.equal(api.budgetedInside(new T.Vector3(2,0,2),()=>false),true);
  }else{
   const api=mutant.create({sources:[mixed()]});
   assert.equal(api.insideAbove(inside),true);
   assert.equal(api.insideAbove(below),false);
  }
 }catch(error){if(!(error instanceof assert.AssertionError))throw error;failed=true;}
 assert(failed,mode+' must be detected');killed.push(mode);
}
console.log(JSON.stringify({pass:true,queries,openCell:openCounts,warmOpenCell:warmOpenCounts,closedAndReversed:true,
 embeddedRecovery:true,asyncEligibility:true,finiteBudget:true,mutantsKilled:killed,nativeAcceptance:false}));
