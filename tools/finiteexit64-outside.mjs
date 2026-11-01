import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {rectangle,witness} from './slopecontact52-witness.mjs';
const dir=resolve(process.argv[2]),out=resolve(process.argv[3]);
const game=JSON.parse(readFileSync(resolve(dir,'game.json')));
const bytes=readFileSync(resolve(dir,'09-outside-pose.json')),pose=JSON.parse(bytes);
const surfaces=game.setup.triangles.map(s=>{
 const a=new T.Vector3(...s.corners[0]),b=new T.Vector3(...s.corners[1]),c=new T.Vector3(...s.corners[2]);
 const u=c.clone().sub(b),v=b.clone().sub(a);
 return rectangle(s.name,a.clone().add(c).multiplyScalar(.5).toArray(),
  u.toArray(),v.toArray(),u.length(),v.length());
});
const group=new T.Group();
for(const m of pose.meshes){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(m.position,3));
 if(m.index)g.setIndex(m.index);
 const mesh=new T.Mesh(g);mesh.name=m.name;mesh.matrixAutoUpdate=false;mesh.matrix.fromArray(m.matrix);group.add(mesh);
}
const original=witness(group,surfaces);
assert.equal(original.triangles,79088);assert.equal(original.meshes,70);
assert.equal(original.covered,pose.physical.covered);
const direction=new T.Vector3(Math.sin(pose.heading),0,Math.cos(pose.heading));
let lo=0,hi=32;
for(let i=0;i<16;i++){
 const distance=(lo+hi)/2;group.position.copy(direction).multiplyScalar(distance);
 if(witness(group,surfaces).covered)lo=distance;else hi=distance;
}
group.position.copy(direction).multiplyScalar(hi);
const exit=witness(group,surfaces),moves=game.moves.filter(r=>r.phase==='outside');
const result={source:dir,poseSha256:createHash('sha256').update(bytes).digest('hex'),
 status:game.status,checks:game.checks,original,
 actualLostRootMotion:moves.reduce((sum,r)=>sum.map((v,k)=>v+r.proposed[k]-r.resolved[k]),[0,0,0]),
 actualPoseRejections:game.observations.filter(r=>r.phase==='outside'&&r.envelope.poseRejected)
  .map(r=>({time:r.time,block:r.envelope.candidate?.blockedCover})),
 frozenExtraExitDistance:hi,frozenExit:exit,
 limit:'Frozen complete geometry only. Extra translation is diagnostic, never applied to the route, and is not proof of a dynamically feasible trajectory.'};
writeFileSync(out,JSON.stringify(result,null,2));
console.log(JSON.stringify({originalCovered:original.covered,lost:result.actualLostRootMotion,
 frozenExtraExitDistance:hi,exitCovered:exit.covered}));
