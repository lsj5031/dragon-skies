import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import * as T from 'three';
import {createCollision} from '../src/world/collision.js';
const dir=resolve(process.argv[2]),out=resolve(process.argv[3]);
const game=JSON.parse(readFileSync(resolve(dir,'game.json')));
const pose=JSON.parse(readFileSync(resolve(dir,'05-second-approach-pose.json')));
const solid=new T.Mesh(new T.BufferGeometry());
solid.geometry.setAttribute('position',new T.Float32BufferAttribute(game.setup.triangles.flatMap(s=>
 [[0,1,2],[0,2,3]].flatMap(ids=>ids.flatMap(i=>s.corners[i]))),3));
const group=new T.Group();group.position.fromArray(pose.root);
for(const m of pose.meshes){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(m.position,3));
 if(m.index)g.setIndex(m.index);
 const mesh=new T.Mesh(g);mesh.name=m.name;mesh.matrixAutoUpdate=false;
 mesh.matrix.fromArray(m.matrix).premultiply(new T.Matrix4().makeTranslation(...pose.root.map(v=>-v)));
 group.add(mesh);
}
const f={position:group.position.clone(),arrivalRevision:0,state:{},targetAlt:128,verticalSpeed:0};
const c=createCollision({sources:[solid],geometricCoverRefinement:true});
c.beginStep(f);c.protectObject(group,f);c.usePosedBodyEnvelope(f);
f.position.fromArray(pose.root);group.position.copy(f.position);c.beginStep(f);c.protectObject(group,f);
c.useAcceptedPoseTransaction(f);c.useContactAwareAdvancement(f);c.useExactLimbSupport(f);c.protectObject(group,f);
f.perched=true;f.finiteSupportLanding=true;
const before=f.position.clone(),desired=before.clone().add(new T.Vector3(0,-.1,0));
const blocked=c.inspectRootSweep(f,desired);
const alternatives=[.01,.025,.05,.1,.25,.5].map(retreat=>{
 const sweep=c.inspectRootSweep(f,desired.clone().add(new T.Vector3(0,0,-retreat)));
 return {retreat,blockers:sweep.blockers.length,first:sweep.blockers[0]};
});
writeFileSync(out,JSON.stringify({source:dir,requested:[0,-.1,0],alternatives},null,2));
c.beginStep(f);f.position.copy(desired);c.resolve(f,1/120);
const after=c.inspectRootSweep(f,f.position);
console.log(JSON.stringify({before:before.toArray(),sourceRoot:pose.root,
 blockers:blocked.blockers.length,first:blocked.blockers[0],
 response:f.position.clone().sub(before).toArray(),remaining:after.blockers.length}));
assert.equal(pose.meshes.length,70);
assert.equal(pose.meshes.reduce((n,m)=>n+(m.index?.length??m.position.length/3)/3,0),79088);
assert(blocked.blockers.some(b=>b.hit?.signedSupport));
assert.equal(after.blockers.length,0);
assert(Math.abs(f.position.y-desired.y)<1e-9,'real complete actor retains feasible requested descent');
assert(f.position.z<before.z,'actual bounded ramp separates backwards');
const result={passed:true,source:dir,meshes:70,triangles:79088,
 requested:desired.clone().sub(before).toArray(),response:f.position.clone().sub(before).toArray(),
 firstSignedBlock:blocked.blockers.find(b=>b.hit?.signedSupport),remainingBlockers:after.blockers.length};
writeFileSync(out,JSON.stringify(result,null,2));console.log(JSON.stringify(result));
