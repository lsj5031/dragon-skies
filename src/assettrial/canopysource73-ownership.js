import * as THREE from 'three';

// Per-crown source geometry bounds, not a camera mask or an enlarged clearing.
// Bounds include alpha-card empty space; this is conservative asset coverage,
// not a claim of opaque-pixel intersection.
export function nativeCrownBounds(group){
  group.updateMatrixWorld(true);
  const bounds=[],instance=new THREE.Matrix4(),world=new THREE.Matrix4();
  group.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material?.name!=='fir_tree_01_twig')return;
    mesh.geometry.computeBoundingBox();
    if(mesh.isInstancedMesh)for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,instance);world.multiplyMatrices(mesh.matrixWorld,instance);
      bounds.push(mesh.geometry.boundingBox.clone().applyMatrix4(world));
    }else bounds.push(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
  });
  return bounds;
}

export function coarseCrownOverlaps(forest,bounds,footprint=false){
  forest.updateMatrixWorld(true);forest.geometry.computeBoundingBox();
  const instance=new THREE.Matrix4(),world=new THREE.Matrix4(),box=new THREE.Box3(),overlaps=[];
  for(let i=0;i<forest.count;i++){
    forest.getMatrixAt(i,instance);world.multiplyMatrices(forest.matrixWorld,instance);
    box.copy(forest.geometry.boundingBox).applyMatrix4(world);
    const crowns=[];
    bounds.forEach((native,j)=>{
      const hit=footprint?box.min.x<=native.max.x&&box.max.x>=native.min.x&&
        box.min.z<=native.max.z&&box.max.z>=native.min.z:box.intersectsBox(native);
      if(hit)crowns.push(j);
    });
    if(crowns.length)overlaps.push({index:i,matrix:instance.clone(),crowns});
  }
  return overlaps;
}

// A native replacement's visual footprint is not its root-radius footprint.
// Freeze the actual inspection view at load. Never retune visibility in flight.
export function projectedCrownOverlaps(forest,bounds,camera){
  camera.updateMatrixWorld(true);forest.updateMatrixWorld(true);forest.geometry.computeBoundingBox();
  const point=new THREE.Vector3(),local=new THREE.Vector3();
  const project=box=>{
    const rect=new THREE.Box2();let front=false;
    for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
      point.set(x,y,z);local.copy(point).applyMatrix4(camera.matrixWorldInverse);
      if(local.z>=-camera.near)continue;
      front=true;point.project(camera);rect.expandByPoint(new THREE.Vector2(point.x,point.y));
    }
    if(!front||rect.max.x< -1||rect.min.x>1||rect.max.y< -1||rect.min.y>1)return null;
    rect.min.max(new THREE.Vector2(-1,-1));rect.max.min(new THREE.Vector2(1,1));return rect;
  };
  const coverage=bounds.map(project),instance=new THREE.Matrix4(),world=new THREE.Matrix4(),box=new THREE.Box3(),overlaps=[];
  for(let i=0;i<forest.count;i++){
    forest.getMatrixAt(i,instance);world.multiplyMatrices(forest.matrixWorld,instance);
    box.copy(forest.geometry.boundingBox).applyMatrix4(world);
    const rect=project(box);if(!rect)continue;
    const crowns=[];coverage.forEach((native,j)=>{if(native?.intersectsBox(rect))crowns.push(j);});
    if(crowns.length)overlaps.push({index:i,matrix:instance.clone(),crowns});
  }
  return overlaps;
}
