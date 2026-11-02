import * as THREE from 'three';
import {FLOOR75,floorGeometry75,rockContacts75} from './canopysource75-floor.js';

const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
function noise(x,z){
  const ix=Math.floor(x),iz=Math.floor(z),u=THREE.MathUtils.smoothstep(x-ix,0,1),v=THREE.MathUtils.smoothstep(z-iz,0,1);
  const a=THREE.MathUtils.lerp(hash(ix+iz*157),hash(ix+1+iz*157),u);
  return THREE.MathUtils.lerp(a,THREE.MathUtils.lerp(hash(ix+(iz+1)*157),hash(ix+1+(iz+1)*157),u),v);
}
export function anchors76(placements,contacts){
  const roots=placements.filter(p=>(p.rootedTree||p.kind.includes('fir'))&&p.x>FLOOR75.minX+2&&p.x<FLOOR75.maxX-2&&p.z>FLOOR75.minZ+2&&p.z<FLOOR75.maxZ-2);
  if(!roots.length||!contacts.length)throw Error('Woodland76 requires actual roots and native rock contacts');
  return [...roots.map((p,i)=>({x:p.x,z:p.z,root:true,group:i%2,radius:2.1+hash(i)*.7})),
    ...contacts.map((p,i)=>({...p,root:false,group:i%2,radius:.95+hash(i+41)*.6}))];
}
export function pocketCoverage76(x,z,anchors){
  const edge=Math.min(x-FLOOR75.minX,FLOOR75.maxX-x,z-FLOOR75.minZ,FLOOR75.maxZ-z);
  if(edge<=0)return [0,0,0,0];
  const broad=noise(x*.77,z*.77),fine=noise(x*3.7+19,z*3.7-27),d=[Infinity,Infinity];
  for(const a of anchors)d[a.group]=Math.min(d[a.group],Math.hypot(x-a.x,z-a.z)/a.radius);
  return [0,1].flatMap(group=>{
    const q=d[group]+(broad-.5)*.58+(fine-.5)*.25;
    const core=(1-THREE.MathUtils.smoothstep(q,.18,1.12))*THREE.MathUtils.smoothstep(edge,0,1.1);
    return [core*.4*(.65+.35*fine),core*.58*(.35+.65*broad)];
  });
}
export function placements76(anchors,heightAt){
  const roots=anchors.filter(p=>p.root),rocks=anchors.filter(p=>!p.root),points=[];
  for(let i=0;i<192;i++){
    const rockContact=i>=96,pool=rockContact?rocks:roots;
    const cluster=Math.floor((i%96)/4),a=pool[rockContact?(cluster*7)%pool.length:cluster%pool.length],j=i%4;
    const yaw=hash(i+211)*Math.PI*2,r=(rockContact?.18:.35)+Math.sqrt((j+.5)/4)*(rockContact?.65:1.15);
    const x=a.x+Math.cos(yaw)*r,z=a.z+Math.sin(yaw)*r;
    points.push({x,z,y:heightAt(x,z)-.035,yaw,scale:.65+hash(i+97)*.9,rockContact});
  }
  return points;
}
export function createPockets76({terrain,maps,fern,rocks,group,resources,heightAt,state}){
  const details=new THREE.Group();details.name='woodland76-floor-detail';group.add(details);
  const contacts=rockContacts75(rocks,heightAt),anchors=anchors76(state.placements,contacts),size=512,layers=[];
  const pixels=Array.from({length:4},()=>new Uint8Array(size*size*4));
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const values=pocketCoverage76(FLOOR75.minX+x/(size-1)*64,FLOOR75.minZ+y/(size-1)*57,anchors);
    for(let k=0;k<4;k++){const a=Math.round(values[k]*255),i=(y*size+x)*4;pixels[k][i]=pixels[k][i+1]=pixels[k][i+2]=a;pixels[k][i+3]=255;}
  }
  for(let k=0;k<4;k++){
    const asset=k%2?'forest_floor':'grass_path_2',tile=k%2?2.1:1,yaw=[.37,1.43,2.61,4.17][k];
    const geometry=floorGeometry75(terrain,tile);resources.add(geometry);
    const uv=geometry.attributes.uv,c=Math.cos(yaw),s=Math.sin(yaw);
    for(let i=0;i<uv.count;i++){const x=uv.getX(i),z=uv.getY(i);uv.setXY(i,c*x-s*z+7.31*k,s*x+c*z-3.17*k);}
    const alpha=new THREE.DataTexture(pixels[k],size,size);resources.add(alpha);
    alpha.channel=1;alpha.magFilter=alpha.minFilter=THREE.LinearFilter;alpha.needsUpdate=true;
    const m=maps[asset],material=new THREE.MeshStandardMaterial({map:m[0],normalMap:m[1],aoMap:m[2],
      roughnessMap:m[2],metalnessMap:m[2],alphaMap:alpha,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-2-k,polygonOffsetUnits:-2-k});
    material.name='woodland76-pocket-'+k;resources.add(material);
    const mesh=new THREE.Mesh(geometry,material);mesh.name=material.name;mesh.matrix.copy(terrain.matrix);mesh.matrixAutoUpdate=false;details.add(mesh);
    layers.push({asset,tile,yaw,triangles:geometry.attributes.position.count/3,maskBytes:pixels[k].byteLength});
  }
  fern.updateMatrixWorld(true);const sources=[];fern.traverse(o=>{if(o.isMesh)sources.push(o);});
  const points=placements76(anchors,heightAt);let fernTriangles=0;
  for(let k=0;k<sources.length;k++){
    const source=sources[k],selected=points.filter((_,i)=>i%sources.length===k),bounds=new THREE.Box3().setFromObject(source);
    const batch=new THREE.InstancedMesh(source.geometry,source.material,selected.length);resources.add(batch);batch.name='woodland76-native-fern-'+k;
    for(const [j,p] of selected.entries()){
      const matrix=new THREE.Matrix4().compose(new THREE.Vector3(p.x,p.y-bounds.min.y*p.scale,p.z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.yaw),new THREE.Vector3().setScalar(p.scale));
      batch.setMatrixAt(j,matrix.multiply(source.matrixWorld));
    }
    batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();details.add(batch);
    fernTriangles+=selected.length*(source.geometry.index?.count??source.geometry.attributes.position.count)/3;
  }
  const extraTriangles=fernTriangles+layers.reduce((s,l)=>s+l.triangles,0);state.triangles+=extraTriangles;
  state.woodland76={bounds:FLOOR75,contacts,anchors,layers,plants:points.length,placements:points,fernBatches:sources.length,
    extraTriangles,fernTriangles,instanceMatrixBytes:points.length*64,
    policy:'remove75strip; tight irregular actual-root/rock litter pockets; four rotated ordinary-PBR UVs at unchanged native physical scales; same192ferns clustered, no added vegetation'};
}
