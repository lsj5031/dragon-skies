import * as THREE from 'three';
import {createFloor77} from './canopysource77-floor.js';

const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
function noise(x,z){
  const ix=Math.floor(x),iz=Math.floor(z),u=THREE.MathUtils.smoothstep(x-ix,0,1),v=THREE.MathUtils.smoothstep(z-iz,0,1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix+iz*157),hash(ix+1+iz*157),u),
    THREE.MathUtils.lerp(hash(ix+(iz+1)*157),hash(ix+1+(iz+1)*157),u),v);
}
export function field79(actors,placements,contacts){
  const roots=[...actors.map(a=>({x:a.native[12],z:a.native[14],root:true})),
    ...placements.filter(p=>p.rootedTree||p.kind.includes('fir')).map(p=>({x:p.x,z:p.z,root:true}))];
  const points=[...roots,...contacts.map(p=>({...p,root:false}))],bins=new Map();
  for(const p of points){const key=[Math.floor(p.x/32),Math.floor(p.z/32)].join(',');if(!bins.has(key))bins.set(key,[]);bins.get(key).push(p);}
  const bounds={minX:Math.min(...roots.map(p=>p.x))-30,maxX:Math.max(...roots.map(p=>p.x))+30,
    minZ:Math.min(...roots.map(p=>p.z))-30,maxZ:Math.max(...roots.map(p=>p.z))+30};
  return {roots,points,bins,bounds};
}
export function coverage79(x,z,field){
  let rootD=Infinity,contactD=Infinity;const ix=Math.floor(x/32),iz=Math.floor(z/32);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)for(const p of field.bins.get([ix+dx,iz+dz].join(','))??[]){
    const d=(x-p.x)**2+(z-p.z)**2;if(p.root)rootD=Math.min(rootD,d);
    contactD=Math.min(contactD,d/(p.root?1:1.7));
  }
  const broad=noise(x*.067,z*.067),medium=noise(x*.24+11,z*.24-7),fine=noise(x*1.17-19,z*1.17+31);
  // Coverage follows actual tree support, never distance to a rectangular edge.
  const forest=1-THREE.MathUtils.smoothstep(Math.sqrt(rootD)+(medium-.5)*9+(fine-.5)*2,8,21);
  const contact=(1-THREE.MathUtils.smoothstep(Math.sqrt(contactD)+(fine-.5)*1.2,.7,2.6));
  const breakup=THREE.MathUtils.smoothstep(fine,.3,.8);
  return [.32+.2*broad,(.01+.04*contact)*breakup,.12+.18*(1-broad),
    (.025+.025*medium+.03*contact)*breakup].map(v=>v*forest);
}
export function geometry79(terrain,bounds,tile,yaw,offset){
  const source=terrain.geometry,p=source.attributes.position,n=source.attributes.normal;
  const arrays={position:[],normal:[],uv:[],uv1:[]},c=Math.cos(yaw),s=Math.sin(yaw);
  for(let i=0;i<source.index.count;i+=3){
    const ids=[0,1,2].map(k=>source.index.getX(i+k)),xs=ids.map(id=>p.getX(id)),zs=ids.map(id=>p.getZ(id));
    if(Math.max(...xs)<bounds.minX||Math.min(...xs)>bounds.maxX||Math.max(...zs)<bounds.minZ||Math.min(...zs)>bounds.maxZ)continue;
    for(const id of ids){
      const x=p.getX(id),z=p.getZ(id),u=x/tile,v=-z/tile;
      arrays.position.push(x,p.getY(id),z);arrays.normal.push(n.getX(id),n.getY(id),n.getZ(id));
      arrays.uv.push(c*u-s*v+7.31*offset,s*u+c*v-3.17*offset);
      arrays.uv1.push((x-bounds.minX)/(bounds.maxX-bounds.minX),(z-bounds.minZ)/(bounds.maxZ-bounds.minZ));
    }
  }
  if(!arrays.position.length)throw Error('Woodland79 requires original terrain triangles');
  const geometry=new THREE.BufferGeometry();
  for(const key of Object.keys(arrays))geometry.setAttribute(key,new THREE.Float32BufferAttribute(arrays[key],key==='position'||key==='normal'?3:2));
  return geometry;
}
export function createFloor79(args){
  createFloor77(args);
  const {group,resources,state,terrain,maps}=args,previous=state.woodland77;
  const field=field79(state.woodland74.actors,state.placements,previous.contacts),details=group.getObjectByName('woodland77-floor-detail');
  details.name='woodland79-floor-detail';const floors=details.children.filter(o=>!o.isInstancedMesh),layers=[],size=1024;
  // Remove all four rectangular carpet assignments before drawing. Same fern
  // matrices and source resources; only owned terrain copies/masks are replaced.
  for(const [k,mesh] of floors.entries()){
    const asset=k%2?'forest_floor':'grass_path_2',tile=k%2?2.1:1,yaw=previous.layers[k].yaw;
    const old=mesh.geometry;resources.delete(old);old.dispose();
    mesh.geometry=geometry79(terrain,field.bounds,tile,yaw,k);resources.add(mesh.geometry);
    const m=mesh.material,t=maps[asset];m.map=t[0];m.normalMap=t[1];m.aoMap=m.roughnessMap=m.metalnessMap=t[2];
    m.color.setRGB(...(k%2?[.65,.74,.48]:[.66,.76,.53]));
    m.name=mesh.name='woodland79-floor-'+k;
    m.alphaMap.image={data:new Uint8Array(size*size*4),width:size,height:size};
    layers.push({asset,tile,yaw,triangles:mesh.geometry.attributes.position.count/3,maskBytes:m.alphaMap.image.data.byteLength});
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const values=coverage79(THREE.MathUtils.lerp(field.bounds.minX,field.bounds.maxX,x/(size-1)),
      THREE.MathUtils.lerp(field.bounds.minZ,field.bounds.maxZ,y/(size-1)),field),i=(y*size+x)*4;
    for(let k=0;k<4;k++){const data=floors[k].material.alphaMap.image.data,a=Math.round(values[k]*255);data[i]=data[i+1]=data[i+2]=a;data[i+3]=255;}
  }
  for(const mesh of floors)mesh.material.alphaMap.needsUpdate=true;
  const extraTriangles=previous.fernTriangles+layers.reduce((s,l)=>s+l.triangles,0);state.triangles+=extraTriangles-previous.extraTriangles;
  state.woodland79={...previous,bounds:field.bounds,layers,extraTriangles,coverageRoots:field.roots,
    policy:'remove77rectangular carpet; actual unchanged tree footprint support, two native-scale soil phases, sparse irregular litter/contact breakup; exact192ferns and200native tree actors; ordinary PBR'};
  delete state.woodland77;
}
