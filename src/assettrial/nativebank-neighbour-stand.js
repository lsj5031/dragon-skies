import * as THREE from 'three';

// Reuse one coherent source neighbourhood, not scattered template placements.
export function createNativeNeighbourStand({trees,forest,terrain,rocks,camera}){
 forest.updateWorldMatrix(true,false);trees.root.updateWorldMatrix(true,true);
 const matrix=new THREE.Matrix4(),point=new THREE.Vector3(),rockBounds=rocks.children.map(o=>new THREE.Box3().setFromObject(o).expandByScalar(5));
 const candidates=[],sightline=new THREE.Raycaster(),eye=camera?.getWorldPosition(new THREE.Vector3());
 for(let i=0;i<forest.count;i++){
  forest.getMatrixAt(i,matrix);point.setFromMatrixPosition(matrix).applyMatrix4(forest.matrixWorld);
  if(point.x< -25||point.x>8||point.z<576||point.z>612||rockBounds.some(b=>b.containsPoint(point)))continue;
  if(camera){const crown=point.clone().add(new THREE.Vector3(0,8,0)),ndc=crown.clone().project(camera),direction=crown.clone().sub(eye),distance=direction.length();if(Math.abs(ndc.x)>.9||Math.abs(ndc.y)>.9||ndc.z< -1||ndc.z>1)continue;sightline.set(eye,direction.normalize());if(sightline.intersectObjects([terrain,rocks],true).some(h=>h.distance<distance-.5))continue;}
  candidates.push({index:i,position:point.clone(),distance:Math.hypot(point.x+5,point.z-600)});
 }
 candidates.sort((a,b)=>a.distance-b.distance||a.index-b.index);
 if(!candidates.length)throw Error('No visible compatible adjoining western cone stand');
 const target=candidates[0],anchor=[...trees.report.trees].sort((a,b)=>b.foliageTriangles-a.foliageTriangles)[0];
 const selected=trees.report.trees.filter(r=>Math.hypot(r.gameRoot[0]-anchor.gameRoot[0],r.gameRoot[2]-anchor.gameRoot[2])<=4);
 const dx=target.position.x-anchor.gameRoot[0],dz=target.position.z-anchor.gameRoot[2],ray=new THREE.Raycaster(),root=new THREE.Group(),trunks=[],foliage=[];
 root.name='native_neighbour_authored_stand';
 const report={targetConeIndex:target.index,center:target.position.toArray(),radius:12,sourceAnchor:anchor.source,sourceRadius:4,translationXZ:[dx,dz],trees:[],removedConeIndices:[],woodTriangles:0,renderTriangles:0,geometryBytesAdded:0,texturesAdded:0,policy:'one source-relative XZ/yaw/scale assembly; roots anchored vertically to unchanged rendered terrain; exact ordinary rendered wood is solid, foliage passable'};
 for(const row of selected){
  const source=trees.root.getObjectByName(row.source),tree=source.clone(true),sourceMeshes=[],meshes=[];
  source.traverse(o=>{if(o.isMesh)sourceMeshes.push(o);});tree.traverse(o=>{if(o.isMesh)meshes.push(o);});
  tree.matrixAutoUpdate=false;tree.matrix.copy(source.matrixWorld);tree.matrix.elements[12]+=dx;tree.matrix.elements[14]+=dz;
  ray.set(new THREE.Vector3(tree.matrix.elements[12],1000,tree.matrix.elements[14]),new THREE.Vector3(0,-1,0));
  const hit=ray.intersectObject(terrain)[0];if(!hit)throw Error('Adjoining authored tree has no rendered support');
  const verticalOffset=hit.point.y-.02-tree.matrix.elements[13];tree.matrix.elements[13]+=verticalOffset;
  tree.name='neighbour_'+row.source;root.add(tree);
  meshes.forEach((mesh,i)=>{
   mesh.customDepthMaterial=sourceMeshes[i].customDepthMaterial;mesh.castShadow=mesh.receiveShadow=true;
   if(trees.trunks.includes(sourceMeshes[i]))trunks.push(mesh);
   if(trees.foliage.includes(sourceMeshes[i]))foliage.push(mesh);
  });
  report.woodTriangles+=row.woodTriangles;report.renderTriangles+=row.woodTriangles+row.foliageTriangles;
  report.trees.push({source:row.source,sourceMatrix:source.matrixWorld.toArray(),matrix:tree.matrix.toArray(),verticalOffset,groundingGap:-.02});
 }
 for(let i=0;i<forest.count;i++){forest.getMatrixAt(i,matrix);point.setFromMatrixPosition(matrix).applyMatrix4(forest.matrixWorld);if(Math.hypot(point.x-target.position.x,point.z-target.position.z)<=12)report.removedConeIndices.push(i);}
 root.updateWorldMatrix(true,true);
 return {root,trunks,foliage,report,hiddenIndices:new Set(report.removedConeIndices)};
}
