import * as T from 'three';

// Independent finite planar-rectangle oracle. Clip complete rendered triangles,
// not collision spheres or just actor vertices, into the authored footprint.
export function rectangle(name, center, u, v, width, depth) {
  u = new T.Vector3(...u).normalize(); v = new T.Vector3(...v).normalize();
  const normal = u.clone().cross(v).normalize();
  if (normal.y < 0) normal.negate();
  return {name, center:new T.Vector3(...center),u,v,normal,width,depth};
}
export function meshFor(s) {
  const corners=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>
    s.center.clone().addScaledVector(s.u,x*s.width/2).addScaledVector(s.v,z*s.depth/2));
  const g=new T.BufferGeometry().setFromPoints(corners);
  g.setIndex([0,1,2,0,2,3]); g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));m.name=s.name;return m;
}
function clip(poly, axis, bound, direction) {
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    const da=direction*(a[axis]-bound),db=direction*(b[axis]-bound);
    if(da<=0)out.push(a);
    if((da<0&&db>0)||(da>0&&db<0)){
      const t=da/(da-db);out.push(a.map((x,k)=>x+(b[k]-x)*t));
    }
  }
  return out;
}
export function witness(group,surfaces) {
  group.updateMatrixWorld(true);
  let triangles=0,meshes=0,hidden=0,minimum=Infinity,worst=null,crossings=0,covered=0;
  const vs=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  group.traverse(o=>{if(o.isMesh&&!o.visible)hidden++;});
  group.traverseVisible(o=>{
    if(!o.isMesh)return;meshes++;
    const p=o.geometry.attributes.position,idx=o.geometry.index,n=idx?.count??p.count;
    triangles+=n/3;
    for(let i=0;i<n;i+=3){
      for(let k=0;k<3;k++)vs[k].fromBufferAttribute(p,idx?idx.getX(i+k):i+k).applyMatrix4(o.matrixWorld);
      for(const s of surfaces){
        let poly=vs.map(v=>{const d=v.clone().sub(s.center);return [d.dot(s.u),d.dot(s.v),d.dot(s.normal)];});
        if(poly.every(p=>p[0]<-s.width/2)||poly.every(p=>p[0]>s.width/2)||
          poly.every(p=>p[1]<-s.depth/2)||poly.every(p=>p[1]>s.depth/2))continue;
        for(const [axis,bound,direction]of [[0,-s.width/2,-1],[0,s.width/2,1],[1,-s.depth/2,-1],[1,s.depth/2,1]]){
          poly=clip(poly,axis,bound,direction);if(!poly.length)break;
        }
        if(!poly.length)continue;covered++;
        const lo=Math.min(...poly.map(p=>p[2])),hi=Math.max(...poly.map(p=>p[2]));
        if(lo< -1e-7&&hi>1e-7)crossings++;
        if(lo<minimum){
          minimum=lo;const q=poly.find(p=>p[2]===lo);
          worst={actorMesh:o.name,actorTriangle:i/3,solid:s.name,signedDistance:lo,
            world:s.center.clone().addScaledVector(s.u,q[0]).addScaledVector(s.v,q[1]).addScaledVector(s.normal,q[2]).toArray(),
            triangle:vs.map(v=>v.toArray())};
        }
      }
    }
  });
  return {triangles,meshes,hidden,covered,minimum,worst,crossings,clear:minimum>=-1e-7};
}
