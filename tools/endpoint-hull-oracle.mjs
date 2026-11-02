// A separating-plane certificate for the convex hull of six endpoint vertices.
// It encloses every linearly interpolated triangle, not a nonlinear rig path.
// false means UNKNOWN, never a collision or clearance certificate.
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export function endpointHullSeparated(before,after,solid){
 const points=[...before,...after];
 for(let k=0;k<3;k++){
  if(Math.max(...points.map(v=>v[k]))<Math.min(...solid.map(v=>v[k]))-1e-10||
     Math.max(...solid.map(v=>v[k]))<Math.min(...points.map(v=>v[k]))-1e-10)return true;
 }
 const edges=solid.map((v,i)=>sub(solid[(i+1)%3],v));
 const normal=cross(edges[0],edges[1]),axes=[normal];
 for(let a=0;a<6;a++)for(let b=a+1;b<6;b++){
  const edge=sub(points[b],points[a]);
  axes.push(cross(normal,edge),...edges.map(e=>cross(edge,e)));
  for(let c=b+1;c<6;c++)axes.push(cross(edge,sub(points[c],points[a])));
 }
 axes.push(...edges.map(e=>cross(normal,e)));
 for(const axis of axes){
  const length=Math.hypot(...axis);if(length<1e-14)continue;
  const n=axis.map(v=>v/length),p=points.map(v=>dot(v,n)),q=solid.map(v=>dot(v,n));
  if(Math.max(...p)<Math.min(...q)-1e-10||Math.max(...q)<Math.min(...p)-1e-10)return true;
 }
 return false;
}
