import * as THREE from 'three';

// Keep the exported source matrices/materials. Replace only repeated draw owners.
export function instanceAuthoredRenderScene(asset){
 asset.updateMatrixWorld(true);
 const groups=new Map();let sourceMeshes=0;
 asset.traverse(object=>{
  if(!object.isMesh)return;
  const materials=[object.material].flat(),key=object.geometry.uuid+':'+materials.map(m=>m.uuid).join(',');
  if(!groups.has(key))groups.set(key,{geometry:object.geometry,material:object.material,matrices:[],names:[]});
  const group=groups.get(key);group.matrices.push(object.matrixWorld.clone());group.names.push(object.name);sourceMeshes++;
 });
 const root=new THREE.Group();root.name='authored_render_quality_slice';
 let instances=0;
 for(const group of groups.values()){
  const mesh=new THREE.InstancedMesh(group.geometry,group.material,group.matrices.length);
  mesh.name='render_batch_'+root.children.length;mesh.userData.sourceNodes=group.names;
  group.matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;
  mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh);instances+=mesh.count;
 }
 // Resources remain owned by the instanced result and are disposed exactly once.
 asset.clear();
 root.userData.summary={batches:groups.size,sourceMeshes,instances,policy:'Exact exported world matrices and unmodified render-source geometry/materials; no proxies or new placement'};
 return root;
}
