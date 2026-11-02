import * as THREE from 'three';
import {PATCH74} from './canopysource74-patch.js';

// Sample the actual original rendered triangles, not the game's bilinear height.
export function triangleSampler97(terrain){
  terrain.updateWorldMatrix(true,false);
  const p=terrain.geometry.attributes.position,index=terrain.geometry.index.array,grid=new Map(),v=new THREE.Vector3();
  const points=Array.from({length:p.count},(_,i)=>v.fromBufferAttribute(p,i).applyMatrix4(terrain.matrixWorld).toArray());
  for(let i=0;i<index.length;i+=3){
    const t=[points[index[i]],points[index[i+1]],points[index[i+2]]];
    const minX=Math.min(...t.map(p=>p[0])),maxX=Math.max(...t.map(p=>p[0])),minZ=Math.min(...t.map(p=>p[2])),maxZ=Math.max(...t.map(p=>p[2]));
    if(maxX<PATCH74.minX-4||minX>PATCH74.maxX+4||maxZ<PATCH74.minZ-4||minZ>PATCH74.maxZ+4)continue;
    for(let x=Math.floor(minX/4);x<=Math.floor(maxX/4);x++)for(let z=Math.floor(minZ/4);z<=Math.floor(maxZ/4);z++){
      const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(t);
    }
  }
  return (x,z)=>{
    let y=-Infinity;
    for(const [a,b,c] of grid.get(Math.floor(x/4)+','+Math.floor(z/4))??[]){
      const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-12)continue;
      const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,w=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;
      if(u>=-1e-7&&w>=-1e-7&&u+w<=1+1e-7)y=Math.max(y,u*a[1]+w*b[1]+(1-u-w)*c[1]);
    }
    if(!Number.isFinite(y))throw Error(`Understory97 outside original terrain: ${x},${z}`);
    return y;
  };
}

export function clusterPlacements97(){
  let seed=97031;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),placements=[];
  for(let cluster=0;cluster<160;cluster++){
    const near=cluster>=128;
    const cx=near?-12+(cluster%8)*10+random()*4:PATCH74.minX+8+random()*254;
    const cz=near?547+Math.floor((cluster-128)/8)*20+random()*5:PATCH74.minZ+8+random()*244;
    for(let i=0;i<8;i++){
      const angle=random()*Math.PI*2,r=Math.sqrt(random())*3.2,x=cx+Math.cos(angle)*r,z=cz+Math.sin(angle)*r;
      // Keep the fixed dragon/root inspection foreground readable, not a new obstacle.
      if(Math.hypot(x-38,z-604)<2.5||Math.hypot(x-18.8,z-580)<1.1)continue;
      placements.push({cluster,x,z,yaw:random()*Math.PI*2,variant:(cluster+i)%4});
    }
  }
  return placements;
}

export async function createUnderstory97({loader,bytes,own,guard,urls,resources,group,state,terrain}){
  const base='/woodland97/shrub_02/',json=JSON.parse(new TextDecoder().decode(await bytes(base+'shrub_02_1k.gltf')));
  await Promise.all([...json.buffers,...json.images].map(async item=>{
    const data=await bytes(base+item.uri),url=URL.createObjectURL(new Blob([data]));urls.add(url);item.uri=url;
  }));
  guard();const asset=await loader.parseAsync(JSON.stringify(json),'');own(asset.scene);guard();
  const sources=asset.scene.children.filter(o=>o.isMesh);
  if(sources.length!==4)throw Error('Understory97 requires four original physical variants');
  const alphaUrl=URL.createObjectURL(new Blob([await bytes(base+'textures/shrub_02_alpha_1k.png')],{type:'image/png'}));urls.add(alphaUrl);
  const alpha=await new THREE.TextureLoader().loadAsync(alphaUrl);resources.add(alpha);guard();alpha.flipY=false;
  const material=sources[0].material;material.alphaMap=alpha;material.needsUpdate=true;
  const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:material.map,alphaMap:alpha,alphaTest:material.alphaTest,side:material.side});
  resources.add(depth);
  const height=triangleSampler97(terrain),placements=clusterPlacements97(),batches=new Map(),v=new THREE.Vector3(),rotation=new THREE.Quaternion(),axis=new THREE.Vector3(0,1,0);
  let triangles=0,minGap=Infinity,maxContactGap=0;
  for(const placement of placements){
    const source=sources[placement.variant],p=source.geometry.attributes.position;
    rotation.setFromAxisAngle(axis,placement.yaw).multiply(source.quaternion);
    const matrix=new THREE.Matrix4().makeRotationFromQuaternion(rotation);matrix.setPosition(placement.x,0,placement.z);
    matrix.fromArray(new Float32Array(matrix.elements));placement.x=matrix.elements[12];placement.z=matrix.elements[14];
    let y=-Infinity;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);y=Math.max(y,height(v.x,v.z)-v.y);}
    placement.y=y;matrix.setPosition(placement.x,y,placement.z);
    // Audit the exact Float32 matrix that the GPU consumes, including seating error.
    const stored=new THREE.Matrix4().fromArray(new Float32Array(matrix.elements));let contact=Infinity;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(stored);contact=Math.min(contact,v.y-height(v.x,v.z));}
    minGap=Math.min(minGap,contact);maxContactGap=Math.max(maxContactGap,Math.abs(contact));placement.minimumGap=contact;
    const key=Math.floor(placement.x/32)+','+Math.floor(placement.z/32)+','+placement.variant;
    if(!batches.has(key))batches.set(key,{source,matrices:[]});batches.get(key).matrices.push(stored);
    triangles+=source.geometry.index.count/3;
  }
  const assembly=new THREE.Group();assembly.name='woodland97-clustered-pass-through-understory';group.add(assembly);
  for(const [key,{source,matrices}] of batches){
    const mesh=new THREE.InstancedMesh(source.geometry,material,matrices.length);mesh.name='woodland97-shrub-'+key;
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;
    mesh.customDepthMaterial=depth;mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();
    resources.add(mesh);assembly.add(mesh);
  }
  state.triangles+=triangles;
  state.woodland97={source:base+'shrub_02_1k.gltf',variants:sources.map(o=>({name:o.name,triangles:o.geometry.index.count/3})),
    clusters:160,plants:placements.length,batches:batches.size,placements,addedTriangles:triangles,minimumGap:minGap,maximumAbsoluteContactGap:maxContactGap,
    nativeScale:1,newSolidObstacles:0,collision:'explicitly pass-through vegetation; unchanged original collision',
    floor:'unchanged96',policy:'native original physical four-variant CC0 shrubs; source PBR plus official alpha; grove-wide deterministic clusters; exact original triangle seating; no tint, floor, fern relocation or collision change'};
}
