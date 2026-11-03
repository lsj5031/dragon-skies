import * as THREE from 'three';

// Sample the actual authored triangles, including non-affine UVs. Neither
// the source buffers nor the authored actor transforms are modified.
export function createSourceGroundSampler(mesh,uvAttribute='uv',bounds=[1,45,566,610]){
 mesh.updateWorldMatrix(true,false);
 const g=mesh.geometry,p=g.attributes.position,uv=g.attributes[uvAttribute],weight=g.attributes.groveWeight,world=[],grid=new Map(),cell=2;
 for(let i=0;i<p.count;i++)world.push(new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld));
 for(let i=0;i<g.index.count;i+=3){
  const ids=[0,1,2].map(k=>g.index.getX(i+k)),v=ids.map(id=>world[id]),xs=v.map(p=>p.x),zs=v.map(p=>p.z);
  if(Math.max(...xs)<bounds[0]||Math.min(...xs)>bounds[1]||Math.max(...zs)<bounds[2]||Math.min(...zs)>bounds[3])continue;
  for(let x=Math.floor(Math.min(...xs)/cell);x<=Math.floor(Math.max(...xs)/cell);x++)for(let z=Math.floor(Math.min(...zs)/cell);z<=Math.floor(Math.max(...zs)/cell);z++){const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(ids);}
 }
 return (x,z)=>{
  for(const ids of grid.get(Math.floor(x/cell)+','+Math.floor(z/cell))??[]){
   const [a,b,c]=ids.map(id=>world[id]),det=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(det)<1e-12)continue;
   const u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/det,v=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/det,w=[u,v,1-u-v];
   if(w.some(t=>t< -1e-5))continue;
   return {height:ids.reduce((n,id,k)=>n+world[id].y*w[k],0),uv:[0,1].map(c=>uv?ids.reduce((n,id,k)=>n+uv.getComponent(id,c)*w[k],0):0),weight:weight?ids.reduce((n,id,k)=>n+weight.getX(id)*w[k],0):undefined};
  }
  throw Error('Missing authored ground triangle '+x+','+z);
 };
}
