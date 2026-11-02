import * as THREE from 'three';
import {triangleSampler97} from './canopysource97-understory.js';

export function materialName98(partition,name,part,triangles){
  const entry=partition.variants[name]?.primitives[part];
  if(!entry||entry.triangles!==triangles||entry.sourceTrianglePositionSHA256!==entry.exportTrianglePositionSHA256||
    !['searsia_lucida','searsia_lucida_leaves'].includes(entry.material))throw Error('Invalid authored LOD2 material partition');
  return entry.material;
}

export function massPlacements98(){
  const centers=[];
  // Broad irregular connected fringes in the actual grove, not a plant-count field.
  for(let i=0;i<12;i++)centers.push({x:-15+i*4.4,z:606+Math.sin(i*.65)*3,role:'foreground-fringe'});
  for(let i=0;i<12;i++)centers.push({x:-14+i*5.4,z:569+Math.sin(i*.7)*4,role:'middle-fringe'});
  for(let i=0;i<8;i++)centers.push({x:15+i*3.6,z:579+Math.sin(i*.6)*2,role:'rock-foot-fringe'});
  for(let i=0;i<16;i++)centers.push({x:-150+(i%4)*62,z:411+Math.floor(i/4)*49,role:'grove-background'});
  const placements=[];
  centers.forEach((c,cluster)=>{
    for(let i=0;i<4;i++){
      const angle=i*Math.PI/2+cluster*.71,r=i===0?0:1.05;
      placements.push({cluster,role:c.role,x:c.x+Math.cos(angle)*r,z:c.z+Math.sin(angle)*r,yaw:cluster*2.399963+i*1.7,variant:(cluster+i)%5});
    }
  });return placements;
}

export async function createMasses98({loader,bytes,own,guard,urls,resources,group,state,terrain,composition99=null}){
  const base='/woodland98/searsia_lucida/';
  const partition=JSON.parse(new TextDecoder().decode(await bytes(base+'MATERIALS.json')));
  const asset=await loader.parseAsync(await bytes(base+'searsia_lucida_author_LOD2.glb'),'');own(asset.scene);guard();
  const sources=asset.scene.children.filter(o=>o.name.endsWith('_LOD2')).sort((a,b)=>a.name.localeCompare(b.name));
  if(sources.length!==7)throw Error('Masses98 requires seven supplier-authored LOD2 variants');
  const maps=await Promise.all(['diff','nor_gl','arm','alpha'].map(async channel=>{
    const ext=channel==='alpha'?'png':'jpg',url=URL.createObjectURL(new Blob([await bytes(base+`textures/searsia_lucida_${channel}_1k.${ext}`)]));urls.add(url);
    const map=await new THREE.TextureLoader().loadAsync(url);resources.add(map);guard();map.flipY=false;
    if(channel==='diff')map.colorSpace=THREE.SRGBColorSpace;return map;
  }));
  const materials=new Map(),depths=new Map(),unusedMaterials=new Set();
  asset.scene.traverse(o=>{if(o.isMesh)unusedMaterials.add(o.material);});
  for(const name of ['searsia_lucida','searsia_lucida_leaves']){
    const foliage=name.endsWith('_leaves');
    const material=new THREE.MeshStandardMaterial({name,map:maps[0],normalMap:maps[1],roughnessMap:maps[2],metalnessMap:maps[2],metalness:0,side:THREE.DoubleSide,
      alphaMap:foliage?maps[3]:null,alphaHash:foliage});
    const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:maps[0],alphaMap:material.alphaMap,alphaHash:foliage,side:THREE.DoubleSide});
    resources.add(material);resources.add(depth);materials.set(name,material);depths.set(name,depth);
  }
  for(const material of unusedMaterials){resources.delete(material);material.dispose();}
  const placements=composition99?.placements??massPlacements98(),height=triangleSampler97(terrain),v=new THREE.Vector3(),axis=new THREE.Vector3(0,1,0),batches=new Map();
  let addedTriangles=0,maxContactGap=0,alphaTriangles=0;
  const variants=sources.map(source=>{
    const pieces=[];source.traverse(o=>{if(o.isMesh)pieces.push(o);});
    // PLACEHOLDER omitted glTF names. Recover the independently proven source partition.
    for(const [part,mesh] of pieces.entries())mesh.material=materials.get(materialName98(partition,source.name,part,mesh.geometry.index.count/3));
    return {source,pieces,triangles:pieces.reduce((n,o)=>n+o.geometry.index.count/3,0)};
  });
  for(const placement of placements){
    const variant=variants[placement.variant],rotation=new THREE.Quaternion().setFromAxisAngle(axis,placement.yaw).multiply(variant.source.quaternion);
    const matrix=new THREE.Matrix4().makeRotationFromQuaternion(rotation);if(composition99)matrix.scale(new THREE.Vector3().setScalar(placement.scale));
    matrix.setPosition(placement.x,0,placement.z);matrix.fromArray(new Float32Array(matrix.elements));
    placement.x=matrix.elements[12];placement.z=matrix.elements[14];let y=-Infinity;
    for(const mesh of variant.pieces){const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);y=Math.max(y,height(v.x,v.z)-v.y);}}
    matrix.setPosition(placement.x,y,placement.z);const stored=new THREE.Matrix4().fromArray(new Float32Array(matrix.elements));let gap=Infinity;
    for(const mesh of variant.pieces){const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(stored);gap=Math.min(gap,v.y-height(v.x,v.z));}}
    placement.y=stored.elements[13];placement.minimumGap=gap;maxContactGap=Math.max(maxContactGap,Math.abs(gap));
    for(const [part,mesh] of variant.pieces.entries()){
      const key=Math.floor(placement.x/32)+','+Math.floor(placement.z/32)+','+placement.variant+','+part;
      if(!batches.has(key))batches.set(key,{mesh,matrices:[]});batches.get(key).matrices.push(stored);
      const triangles=mesh.geometry.index.count/3;addedTriangles+=triangles;if(mesh.material.alphaHash)alphaTriangles+=triangles;
    }
  }
  const assembly=new THREE.Group();assembly.name=composition99?.assemblyName??(composition99?'woodland99-irregular-mixed-groups':'woodland98-authored-broad-masses');group.add(assembly);
  for(const [key,{mesh:source,matrices}] of batches){
    const mesh=new THREE.InstancedMesh(source.geometry,source.material,matrices.length);mesh.name=(composition99?.meshPrefix??(composition99?'woodland99-group-':'woodland98-mass-'))+key;
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.customDepthMaterial=depths.get(source.material.name);
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();resources.add(mesh);assembly.add(mesh);
  }
  // Release unused authored variants;98 excludes f/g,99 uses the lower forms.
  for(const [i,variant] of variants.entries())if(!placements.some(p=>p.variant===i))for(const mesh of variant.pieces){resources.delete(mesh.geometry);mesh.geometry.dispose();}
  state.triangles+=addedTriangles;
  state.woodland98={source:base+'searsia_lucida_author_LOD2.glb',plants:placements.length,clusters:48,batches:batches.size,variants:variants.map(v=>({name:v.source.name,triangles:v.triangles})),
    placements,addedTriangles,alphaTriangles,maximumAbsoluteContactGap:maxContactGap,removed97Plants:1280,removed97Triangles:8721280,
    triangleDeltaFrom97:addedTriangles-8721280,nativeScale:1,newSolidObstacles:0,collision:'explicitly pass-through shrubs; existing collision unchanged',
    alphaPolicy:'original official alpha PNG; stable alphaHash on foliage and matching private depth; no blending sort, no tint; overdraw not inferred from triangle count',
    policy:'supplier authored LOD2 a-e physical broad masses; f/g inspected and excluded as small; replace97 assignment, unchanged96 floor/208 trees/240 ferns/log/gameplay'};
  if(composition99){
    const q=state.woodland98;delete state.woodland98;
    state.woodland99={...q,clusters:new Set(placements.map(p=>p.cluster)).size,nativeScale:'uniform scale .78–1.15 around authored size',
      removed98Plants:192,removed98Triangles:6840868,triangleDeltaFrom98:addedTriangles-6840868,rockBounds:composition99.rockBounds,clearing:composition99.clearing,
      policy:'remove98 rows; fewer irregular mixed-height groups; mature C/D/E near view and juvenile f/g rock/root transition; clear central opening and trunk collars; unchanged96 floor/source PBR/gameplay; explicit pass-through'};
    delete state.woodland99.removed97Plants;delete state.woodland99.removed97Triangles;delete state.woodland99.triangleDeltaFrom97;
    state.woodland99.maturePlants=placements.filter(p=>p.role==='group-mature').length;
    state.woodland99.lowPlants=placements.length-state.woodland99.maturePlants;
    state.woodland99.alphaSurfaceAreaSquareMeters=placements.reduce((n,p)=>n+partition.variants[variants[p.variant].source.name].primitives[1].surfaceAreaSquareMeters*p.scale*p.scale,0);
    state.woodland99.wholeAtlasMeanAlpha=partition.wholeAtlasMeanAlpha;
    if(placements.length>=192||addedTriangles>=6840868||alphaTriangles>=1425332)throw Error('99 composition exceeded98 plant/triangle/alpha cost ceiling');
  }
}
