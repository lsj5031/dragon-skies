// Independent convex swept-triangle/finite-triangle SAT. A translated triangle
// sweeps its convex hull exactly, not a sampled pose or a collision sphere.
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const edges=t=>t.map((p,i)=>sub(t[(i+1)%3],p));
export function sweptTriangleHit(actor,move,solid) {
  const swept=[...actor,...actor.map(p=>p.map((v,i)=>v+move[i]))];
  for(let k=0;k<3;k++)if(Math.max(...swept.map(p=>p[k]))<Math.min(...solid.map(p=>p[k]))||
    Math.max(...solid.map(p=>p[k]))<Math.min(...swept.map(p=>p[k])))return false;
  const a=edges(actor),b=edges(solid),an=cross(a[0],a[1]),bn=cross(b[0],b[1]);
  const axes=[an,bn,cross(an,move),...a.map(e=>cross(e,move)),
    ...[...a,move].flatMap(e=>b.map(f=>cross(e,f))),
    ...a.map(e=>cross(an,e)),...b.map(e=>cross(bn,e))];
  for(const axis of axes){
    const length=Math.hypot(...axis);if(length<1e-12)continue;
    const n=axis.map(v=>v/length),p=swept.map(v=>dot(v,n)),q=solid.map(v=>dot(v,n));
    if(Math.max(...p)<Math.min(...q)-1e-9||Math.max(...q)<Math.min(...p)-1e-9)return false;
  }
  return true;
}
export function worldTriangles(mesh) {
  const p=mesh.position,m=mesh.matrix,vertices=[];
  for(let i=0;i<p.length;i+=3)vertices.push([
    m[0]*p[i]+m[4]*p[i+1]+m[8]*p[i+2]+m[12],
    m[1]*p[i]+m[5]*p[i+1]+m[9]*p[i+2]+m[13],
    m[2]*p[i]+m[6]*p[i+1]+m[10]*p[i+2]+m[14]]);
  const idx=mesh.index??Array.from({length:vertices.length},(_,i)=>i),triangles=[];
  for(let i=0;i<idx.length;i+=3)triangles.push([vertices[idx[i]],vertices[idx[i+1]],vertices[idx[i+2]]]);
  return triangles;
}
export function checkSweep(meshes,move,solids) {
  let triangles=0,pairs=0;const hits=[];
  for(const mesh of meshes)for(const [triangle,vs] of worldTriangles(mesh).entries()){
    triangles++;
    for(const [solid,s] of solids.entries()){
      pairs++;
      if(sweptTriangleHit(vs,move,s))hits.push({mesh:mesh.name,triangle,solid,vertices:vs});
    }
  }
  return {triangles,pairs,hits,clear:hits.length===0};
}
