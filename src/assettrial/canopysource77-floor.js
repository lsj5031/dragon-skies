import * as THREE from 'three';
import {createPockets76} from './canopysource76-pockets.js';

export const FLOOR77={minX:-25,maxX:73,minZ:532,maxZ:622};
const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
function noise(x,z){
  const ix=Math.floor(x),iz=Math.floor(z),u=THREE.MathUtils.smoothstep(x-ix,0,1),v=THREE.MathUtils.smoothstep(z-iz,0,1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix+iz*157),hash(ix+1+iz*157),u),
    THREE.MathUtils.lerp(hash(ix+(iz+1)*157),hash(ix+1+(iz+1)*157),u),v);
}
export function links77(anchors){
  const roots=anchors.filter(a=>a.root),links=[];
  for(let i=0;i<roots.length;i++){
    let nearest=-1,d=25;
    for(let j=0;j<roots.length;j++)if(i!==j){const q=Math.hypot(roots[i].x-roots[j].x,roots[i].z-roots[j].z);if(q<d){d=q;nearest=j;}}
    if(nearest>=0&&!links.some(([a,b])=>a===roots[nearest]&&b===roots[i]))links.push([roots[i],roots[nearest]]);
  }
  return links;
}
export function coverage77(x,z,anchors,links){
  const edge=Math.min(x-FLOOR77.minX,FLOOR77.maxX-x,z-FLOOR77.minZ,FLOOR77.maxZ-z);
  if(edge<=0)return [0,0,0,0];
  const broad=noise(x*.071,z*.071),medium=noise(x*.29+11,z*.29-7),fine=noise(x*2.3-19,z*2.3+31);
  const fade=THREE.MathUtils.smoothstep(edge,0,6+medium*4);
  let contact=0,bridge=0;
  for(const a of anchors){
    const d=Math.hypot(x-a.x,z-a.z)/a.radius+(medium-.5)*1.2+(fine-.5)*.85;
    contact=Math.max(contact,(1-THREE.MathUtils.smoothstep(d,.1,1.35))*(.35+.65*fine));
  }
  for(const [a,b] of links){
    const dx=b.x-a.x,dz=b.z-a.z,t=THREE.MathUtils.clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
    bridge=Math.max(bridge,(1-THREE.MathUtils.smoothstep(Math.hypot(x-a.x-t*dx,z-a.z-t*dz)+(medium-.5)*1.6,.25,1.5))*(.3+.7*fine));
  }
  // A continuous low-contrast field replaces76's zero-between-oval-pockets
  // assignment. Contacts and links only modulate this field, not dark rings.
  return [.56+.2*(1-broad),.025+.13*contact+.035*bridge,
    .12+.22*broad+.035*contact+.045*bridge,.025+.075*contact*medium+.035*medium*fine].map(v=>v*fade);
}
export function geometry77(terrain,tile,yaw,offset=0){
  const source=terrain.geometry,p=source.attributes.position,n=source.attributes.normal;
  const arrays={position:[],normal:[],uv:[],uv1:[]},c=Math.cos(yaw),s=Math.sin(yaw);
  for(let i=0;i<source.index.count;i+=3){
    const ids=[0,1,2].map(k=>source.index.getX(i+k)),xs=ids.map(id=>p.getX(id)),zs=ids.map(id=>p.getZ(id));
    if(Math.max(...xs)<FLOOR77.minX||Math.min(...xs)>FLOOR77.maxX||Math.max(...zs)<FLOOR77.minZ||Math.min(...zs)>FLOOR77.maxZ)continue;
    for(const id of ids){
      const x=p.getX(id),z=p.getZ(id),u=x/tile,v=-z/tile;
      arrays.position.push(x,p.getY(id),z);arrays.normal.push(n.getX(id),n.getY(id),n.getZ(id));
      arrays.uv.push(c*u-s*v+7.31*offset,s*u+c*v-3.17*offset);
      arrays.uv1.push((x-FLOOR77.minX)/98,(z-FLOOR77.minZ)/90);
    }
  }
  if(!arrays.position.length)throw Error('Woodland77 requires original terrain triangles');
  const geometry=new THREE.BufferGeometry();
  for(const key of Object.keys(arrays))geometry.setAttribute(key,new THREE.Float32BufferAttribute(arrays[key],key==='position'||key==='normal'?3:2));
  return geometry;
}
export function createFloor77(args){
  // Reuse the exact192native fern matrices/resources. Replace all four floor
  // assignments before any render, instead of layering a fix over76's islands.
  createPockets76(args);
  const {state,group,terrain,maps,resources}=args,previous=state.woodland76;
  const details=group.getObjectByName('woodland76-floor-detail');details.name='woodland77-floor-detail';
  const anchors=previous.anchors,links=links77(anchors),floors=details.children.filter(o=>!o.isInstancedMesh),layers=[];
  for(const [k,mesh] of floors.entries()){
    const asset=k===2?'grass_path_2':'forest_floor',tile=k===2?1:2.1,yaw=previous.layers[k].yaw;
    const old=mesh.geometry;resources.delete(old);old.dispose();
    mesh.geometry=geometry77(terrain,tile,yaw,k);resources.add(mesh.geometry);
    const material=mesh.material,m=maps[asset];
    material.map=m[0];material.normalMap=m[1];material.aoMap=material.roughnessMap=material.metalnessMap=m[2];
    material.normalScale.set(.4,.4);material.roughness=.96;
    material.color.setRGB(...(k===0?[.78,.82,.60]:k===2?[.65,.71,.46]:[.62,.72,.48]));
    material.name=mesh.name='woodland77-floor-'+k;
    layers.push({asset,tile,yaw,triangles:mesh.geometry.attributes.position.count/3,maskBytes:material.alphaMap.image.data.byteLength});
  }
  const size=floors[0].material.alphaMap.image.width;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const values=coverage77(FLOOR77.minX+x/(size-1)*98,FLOOR77.minZ+y/(size-1)*90,anchors,links),i=(y*size+x)*4;
    for(let k=0;k<4;k++){const data=floors[k].material.alphaMap.image.data,a=Math.round(values[k]*255);data[i]=data[i+1]=data[i+2]=a;}
  }
  for(const mesh of floors)mesh.material.alphaMap.needsUpdate=true;
  const extraTriangles=previous.fernTriangles+layers.reduce((s,l)=>s+l.triangles,0);
  state.triangles+=extraTriangles-previous.extraTriangles;
  state.woodland77={...previous,bounds:FLOOR77,layers,links,extraTriangles,
    policy:'replace isolated76mask with continuous low-contrast native-scale grass/soil/litter field, irregular contact interiors and faint broken links; exact76fern matrices; ordinary PBR only'};
  delete state.woodland76;
}
