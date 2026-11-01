import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as T from 'three';
const base='d881697da94300af64b7cb6d03ea8b8b173dfdd7';
const source=readFileSync(new URL('../src/world/collision.js',import.meta.url),'utf8');
async function load(text){
 text=text.replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replace('    inspectTriangleCovers:', '    treeProbe:coverHierarchy, candidatesProbe:coverCandidates,\n    inspectTriangleCovers:');
 return (await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'))).createCollision;
}
const old=await load(execFileSync('git',['-C',new URL('../',import.meta.url).pathname,
 'show',`${base}:src/world/collision.js`],{encoding:'utf8'}));
const current=await load(source);
const flatten=tree=>tree.roots.map(function visit(n){return {
 min:n.min.toArray(),max:n.max.toArray(),start:n.start,end:n.end,index:n.index,
 support:n.support?.constant,children:n.children.map(visit)};});
function exercise(create){
 const mesh=new T.Mesh(new T.PlaneGeometry(4,4));mesh.rotation.x=-Math.PI/2;
 const c=create({sources:[mesh],geometricCoverRefinement:true});
 const oracle=old({sources:[mesh],geometricCoverRefinement:true});
 const support=new T.Plane(new T.Vector3(0,1,0),0),saved=[{},{}],roots=[{},{}];
 let covers=Array.from({length:128},(_,i)=>({source:{parent:roots[i%2]},saved:saved[i%2],
  center:new T.Vector3(i/16,.2,0),r:.1,previous:{center:new T.Vector3(i/16,.3,0),r:.12}}));
 let accepted=null,proposal=null,reuses=0;
 for(let step=0;step<80;step++){
  if(step===12||step===35){
   const parent=covers[0],children=[0,1].map(i=>({...parent,source:{parent:parent.source},
    center:parent.center.clone().add(new T.Vector3(i*.02,0,0))}));
   covers.splice(0,1,...children);
  }
  if(step===50)covers[3]={...covers[3],source:{parent:{}},saved:{}};
  if(step===60)covers.reverse();
  for(const [i,s] of covers.entries()){
   s.center.set((i%19)/5,Math.sin(step*.3+i)*.4,(i%11)/5);
   s.previous={center:s.center.clone().add(new T.Vector3(.01,-.02,.03)),r:.08+(i%3)*.02};
   s.r=.09+(step%3)*.01;
   s.support=step%4===0||i%2?null:support;
  }
  const before=accepted&&JSON.stringify(flatten(accepted));
  const oldProposal=proposal;
  proposal=c.treeProbe(covers,true,proposal);
  reuses+=Number(proposal===oldProposal);
  assert.deepEqual(flatten(proposal),flatten(oracle.treeProbe(covers,true)),'posed exact bounds and identity');
  if(accepted)assert.equal(JSON.stringify(flatten(accepted)),before,'proposal/rollback cannot mutate accepted bounds');
  for(const move of [new T.Vector3(),new T.Vector3(.01,-.3,.2)])
   assert.deepEqual([...c.candidatesProbe(proposal,move,support)],
    [...oracle.candidatesProbe(oracle.treeProbe(covers,true),move,support)],'candidate order');
  accepted=c.treeProbe(covers,false,accepted);
  assert.deepEqual(flatten(accepted),flatten(oracle.treeProbe(covers)),'accepted refit after publication');
 }
 assert.equal(reuses,79,'persistent allocation reuse is exercised');
 return {steps:80,reuses};
}
const result=exercise(current);
const mutant=await load(source.replace('        node.index = undefined;','        // unsafe stale leaf index'));
assert.throws(()=>exercise(mutant),/posed exact bounds/,'permanent split must invalidate former leaf identity');
writeFileSync(process.argv[2],JSON.stringify({passed:true,base,...result,unsafeStaleIndexKilled:true},null,2));
console.log(result);
