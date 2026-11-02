import * as THREE from 'three';

// Same static world-cell batching used by coast-shadows; let Three's normal
// per-pass frustum test decide what to submit, never change actor visibility.
export function partitionNative78({group,resources,state}){
  const sources=group.children.filter(o=>o.isInstancedMesh&&o.name.startsWith('woodland69-shared-author-'));
  const actors=state.woodland74.actors,cells=new Map(),size=64;
  if(sources.length!==4||actors.length!==200)throw Error('Native78 requires the existing200actor/four-source parcel');
  actors.forEach((a,i)=>{
    const key=[Math.floor(a.native[12]/size),Math.floor(a.native[14]/size)].join(',');
    if(!cells.has(key))cells.set(key,[]);cells.get(key).push(i);
  });
  let bytes=0,batches=0;
  const matrix=new THREE.Matrix4();
  for(const [sourceIndex,source] of sources.entries()){
    for(const [cell,indices] of cells){
      const batch=new THREE.InstancedMesh(source.geometry,source.material,indices.length);
      batch.name='woodland78-native-cell-'+sourceIndex+'-'+cell;
      batch.matrix.copy(source.matrix);batch.matrixAutoUpdate=source.matrixAutoUpdate;
      batch.castShadow=source.castShadow;batch.receiveShadow=source.receiveShadow;
      batch.renderOrder=source.renderOrder;batch.layers.mask=source.layers.mask;
      batch.userData.native78={source:sourceIndex,cell,indices};
      indices.forEach((id,j)=>{source.getMatrixAt(id,matrix);batch.setMatrixAt(j,matrix);});
      batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();
      resources.add(batch);group.add(batch);bytes+=batch.instanceMatrix.array.byteLength;batches++;
    }
    group.remove(source);resources.delete(source);source.dispose();
  }
  state.woodland78={cellMeters:size,cells:cells.size,sourcePrimitives:4,batches,actors:actors.length,
    instanceMatrixBytes:bytes,residentTreeTriangles:10985400,
    policy:'exact complete native B LOD2 geometry/materials and float32 transforms; static cells, standard per-pass conservative frustum culling, no LOD switch or global hooks'};
}
