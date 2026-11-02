import assert from 'node:assert/strict';
import * as T from 'three';
export function actorTriangles(group){
 group.updateMatrixWorld(true);const meshes=[];let count=0;
 group.traverseVisible(o=>{if(o.isMesh){meshes.push(o);count+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
 const data=new Float64Array(count*9),v=new T.Vector3();let at=0;
 for(const o of meshes){
  const p=o.geometry.attributes.position,idx=o.geometry.index;
  for(let i=0;i<(idx?.count??p.count);i++){
   v.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);
   data[at++]=v.x;data[at++]=v.y;data[at++]=v.z;
  }
 }
 return data;
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// Continuous SAT for rigid translation of complete triangles, independent of
// collision covers. Extra in-plane axes cover coplanar/degenerate surfaces.
function intersects(a,b,move){
 for(let k=0;k<3;k++){
  const lo=Math.min(...a.map(v=>v[k]))+Math.min(0,move[k]);
  const hi=Math.max(...a.map(v=>v[k]))+Math.max(0,move[k]);
  if(hi<Math.min(...b.map(v=>v[k]))-1e-9||lo>Math.max(...b.map(v=>v[k]))+1e-9)return false;
 }
 const ae=[sub(a[1],a[0]),sub(a[2],a[1]),sub(a[0],a[2])];
 const be=[sub(b[1],b[0]),sub(b[2],b[1]),sub(b[0],b[2])];
 const an=cross(ae[0],ae[1]),bn=cross(be[0],be[1]);
 const axes=[an,bn,...ae.flatMap(e=>be.map(f=>cross(e,f))),
  ...ae.map(e=>cross(an,e)),...be.map(e=>cross(bn,e))];
 let enter=0,leave=1;
 for(const axis of axes){
  const length=Math.hypot(...axis);if(length<1e-14)continue;
  const n=axis.map(x=>x/length),ap=a.map(v=>dot(v,n)),bp=b.map(v=>dot(v,n));
  const amin=Math.min(...ap),amax=Math.max(...ap),bmin=Math.min(...bp),bmax=Math.max(...bp);
  const speed=dot(move,n);
  if(Math.abs(speed)<1e-14){if(amax<bmin-1e-9||amin>bmax+1e-9)return false;continue;}
  const t1=(bmin-amax-1e-9)/speed,t2=(bmax-amin+1e-9)/speed;
  enter=Math.max(enter,Math.min(t1,t2));leave=Math.min(leave,Math.max(t1,t2));
  if(enter>leave)return false;
 }
 return enter<=leave;
}
export function verifyRetreatSweep(before,after,move,surfaces){
 assert.equal(before.length,79088*9);assert.equal(after.length,before.length);
 let maxError=0;
 for(let i=0;i<before.length;i++)maxError=Math.max(maxError,Math.abs(after[i]-before[i]-move[i%3]));
 assert(maxError<1e-9,'retreat is a pure continuous translation of every actual vertex');
 const solids=surfaces.flatMap(s=>[[0,1,2],[0,2,3]].map(ids=>ids.map(i=>s.corners[i])));
 let pairs=0;
 for(let i=0;i<before.length;i+=9){
  const tri=[0,3,6].map(k=>Array.from(before.subarray(i+k,i+k+3)));
  for(const solid of solids){pairs++;assert(!intersects(tri,solid,move),'full translated triangle sweep intersects fixture');}
 }
 return {triangles:79088,pairs,move,maxError,continuousIntersections:0};
}
