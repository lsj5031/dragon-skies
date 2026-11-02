import * as THREE from 'three';

export async function createLitter91({loader,bytes,own,guard,urls,resources,group,state,heightAt}){
  const base='/woodland91/dead_tree_trunk_02/';
  const json=JSON.parse(new TextDecoder().decode(await bytes(base+'dead_tree_trunk_02_1k.gltf')));
  const entries=[...json.buffers,...json.images];
  await Promise.all(entries.map(async item=>{
    const data=await bytes(base+item.uri),url=URL.createObjectURL(new Blob([data],{
      type:item.uri.endsWith('.bin')?'application/octet-stream':'image/jpeg'}));
    urls.add(url);item.uri=url;
  }));
  guard();const asset=await loader.parseAsync(JSON.stringify(json),'');own(asset.scene);guard();
  const sources=[];asset.scene.traverse(o=>{if(o.isMesh)sources.push(o);});
  if(sources.length!==1)throw Error('Litter91 requires one intact authored fallen log');
  const source=sources[0],geometry=source.geometry;
  if(!source.material.map?.image||!source.material.normalMap?.image||
    !source.material.roughnessMap?.image||source.material.metalnessMap!==source.material.roughnessMap)
    throw Error('Litter91 requires all three decoded original PBR maps');
  const triangles=(geometry.index?.count??geometry.attributes.position.count)/3;
  const attributeBytes=Object.values(geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0),indexBytes=geometry.index?.array.byteLength??0;
  if(triangles!==83128||attributeBytes+indexBytes!==1974352)throw Error('Litter91 source geometry mismatch');
  // Do not let the renderer's shared depth material retain this disposable map.
  const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
  resources.add(depth);
  const assembly=new THREE.Group();assembly.name='woodland91-authored-litter';const placements=[];
  for(const [x,z,yaw] of [[21.8,582.9,-.35],[26.9,582.4,.85]]){
    const mesh=source.clone(),wrapper=new THREE.Group();wrapper.name='woodland91-fallen-log';
    mesh.customDepthMaterial=depth;
    const e=.5,normal=new THREE.Vector3(heightAt(x-e,z)-heightAt(x+e,z),2*e,heightAt(x,z-e)-heightAt(x,z+e)).normalize();
    wrapper.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),normal)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw));
    wrapper.position.set(x,0,z);wrapper.add(mesh);wrapper.updateMatrixWorld(true);
    const p=geometry.attributes.position,v=new THREE.Vector3();let seat=-Infinity;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
      seat=Math.max(seat,heightAt(v.x,v.z)-v.y);
    }
    wrapper.position.y=seat;wrapper.updateMatrixWorld(true);assembly.add(wrapper);
    placements.push({x,z,y:seat,yaw,normal:normal.toArray(),matrix:wrapper.matrix.toArray()});
  }
  group.add(assembly);state.triangles+=triangles*2;
  state.woodland91={modules:2,sourceTriangles:triangles,addedTriangles:triangles*2,attributeBytes,indexBytes,
    geometryBytes:attributeBytes+indexBytes,sharedGeometries:1,sharedMaterials:1,ownedDepthMaterials:1,sourceTextures:3,placements,
    source:base+'dead_tree_trunk_02_1k.gltf',
    policy:'two complete native authored CC0 dead logs in one root-to-rock patch; rigid terrain-normal seating without mesh edits/burial; exact90trees/ferns/ground/collision; existing88shadow owner; passable inspection art only'};
}
