import * as THREE from 'three';

// A world-space woodland parcel, independent of inspection camera or visibility.
export const PATCH74={minX:-170,maxX:100,minZ:390,maxZ:650};
export function selectPatch74(forest){
  const selected=[],m=new THREE.Matrix4();
  for(let i=0;i<forest.count;i++){
    forest.getMatrixAt(i,m);const e=m.elements;
    if(e[12]>=PATCH74.minX&&e[12]<=PATCH74.maxX&&e[14]>=PATCH74.minZ&&e[14]<=PATCH74.maxZ)
      selected.push({i,m:m.clone()});
  }
  if(!selected.length||selected.length>240)throw Error('Woodland74 parcel must contain1–240 actual actors');
  return selected;
}

export function rootPatch74(selected,meshes,heightAt){
  const combined=new THREE.Matrix4();
  for(const actor of selected){
    const placement=actor.m.clone(),x=placement.elements[12],z=placement.elements[14];
    placement.elements[13]=0;
    let minY=Infinity;
    // Exact source vertices, not a rotated AABB that can float roots above soil.
    for(const mesh of meshes){
      combined.multiplyMatrices(placement,mesh.matrixWorld);
      const p=mesh.geometry.attributes.position,e=combined.elements;
      for(let i=0;i<p.count;i++)minY=Math.min(minY,e[1]*p.getX(i)+e[5]*p.getY(i)+e[9]*p.getZ(i)+e[13]);
    }
    const ground=heightAt(x,z);
    placement.elements[13]=ground-.02-minY;
    actor.placement=placement;actor.ground=ground;actor.rootY=minY+placement.elements[13];
  }
}
