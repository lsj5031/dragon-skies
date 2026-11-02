import * as THREE from 'three';

const outline=[[18.2,580.15],[18.65,579.85],[19.15,579.95],[19.72,580.4],[19.58,581.12],[19.02,581.38],[18.5,581.05]];
const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453123;return v-Math.floor(v);};
function inside(x,z){
  let yes=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const [a,b]=outline[i],[c,d]=outline[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes;
  }
  return yes;
}

export async function createLeaves93({loader,bytes,own,guard,urls,resources,group,state,heightAt}){
  const logs=group.getObjectByName('woodland91-authored-litter'),bark=logs.children.slice(1),removed=new Set();
  if(bark.length!==2)throw Error('Leaves93 requires direct92 bark assignment');
  for(const wrapper of bark){
    wrapper.traverse(o=>{if(o.isMesh){removed.add(o.geometry);removed.add(o.material);for(const v of Object.values(o.material))if(v?.isTexture)removed.add(v);}});
    wrapper.removeFromParent();
  }
  for(const resource of removed){resources.delete(resource);resource.dispose();}
  state.triangles-=79722;state.woodland92.supersededBy93=true;
  const base='/woodland93/native-leaves/',json=JSON.parse(new TextDecoder().decode(await bytes(base+'leaves.gltf')));
  const provenance=JSON.parse(new TextDecoder().decode(await bytes(base+'PROVENANCE.json')));
  await Promise.all([...json.buffers,...json.images].map(async item=>{
    const data=await bytes(base+item.uri),url=URL.createObjectURL(new Blob([data],{type:item.uri.endsWith('.bin')?'application/octet-stream':item.uri.endsWith('.png')?'image/png':'image/jpeg'}));urls.add(url);item.uri=url;
  }));
  guard();const asset=await loader.parseAsync(JSON.stringify(json),'');own(asset.scene);guard();
  const sources=[];asset.scene.traverse(o=>{if(o.isMesh)sources.push(o);});
  if(sources.length!==6||provenance.leaves.length!==6)throw Error('Leaves93 requires six complete source components');
  const material=sources[0].material;
  if(!material.map?.image||!material.normalMap?.image||!material.roughnessMap?.image)throw Error('Leaves93 requires decoded original leaf PBR images');
  // Same source alpha policy used by87, without changing leaf colors or maps.
  material.alphaHash=true;material.transparent=false;material.depthWrite=true;material.alphaTest=0;material.needsUpdate=true;
  const candidates=[];
  for(let i=0;i<1600;i++){
    const x=18.15+hash(i*4+1)*1.65,z=579.8+hash(i*4+2)*1.65;
    if(inside(x,z)&&Math.hypot(x-18.8,z-580)>.18)candidates.push({x,z,yaw:hash(i*4+3)*Math.PI*2});
    if(candidates.length===320)break;
  }
  if(candidates.length!==320)throw Error('Leaves93 bounded patch incomplete');
  const assembly=new THREE.Group();assembly.name='woodland93-native-leaf-patch';
  const matrices=sources.map(()=>[]),placements=[],v=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),dummy=new THREE.Object3D();
  let minimumClearance=Infinity,maximumRelief=0;
  for(const [i,placement] of candidates.entries()){
    const variant=i%sources.length,source=sources[variant],record=provenance.leaves[variant],{x,z,yaw}=placement,e=.25;
    const normal=new THREE.Vector3(heightAt(x-e,z)-heightAt(x+e,z),2*e,heightAt(x,z-e)-heightAt(x,z+e)).normalize();
    dummy.quaternion.setFromUnitVectors(up,normal).multiply(new THREE.Quaternion().setFromAxisAngle(up,yaw))
      .multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...record.normal),up));
    dummy.position.fromArray(record.center).negate().applyQuaternion(dummy.quaternion).add(new THREE.Vector3(x,0,z));dummy.updateMatrix();
    const p=source.geometry.attributes.position;let seat=-Infinity;
    for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k).applyMatrix4(dummy.matrix);seat=Math.max(seat,heightAt(v.x,v.z)-v.y);}
    dummy.position.y+=seat;dummy.updateMatrix();
    let low=Infinity,high=0;
    for(let k=0;k<p.count;k++){v.fromBufferAttribute(p,k).applyMatrix4(dummy.matrix);const gap=v.y-heightAt(v.x,v.z);low=Math.min(low,gap);high=Math.max(high,gap);}
    minimumClearance=Math.min(minimumClearance,low);maximumRelief=Math.max(maximumRelief,high);
    matrices[variant].push(dummy.matrix.clone());placements.push({...placement,variant,minimumClearance:low,relief:high,matrix:dummy.matrix.toArray()});
  }
  for(const [i,source] of sources.entries()){
    const instances=new THREE.InstancedMesh(source.geometry,material,matrices[i].length);instances.name='woodland93-leaf-variant-'+i;
    instances.customDepthMaterial=logs.children[0].children[0].customDepthMaterial;
    matrices[i].forEach((m,k)=>instances.setMatrixAt(k,m));instances.instanceMatrix.needsUpdate=true;resources.add(instances);assembly.add(instances);
  }
  group.add(assembly);state.triangles+=320*170;
  state.woodland93={patches:1,leaves:320,variants:6,sourceTriangles:1020,addedTriangles:54400,removedBarkTriangles:79722,triangleDeltaFrom92:-25322,
    geometryBytes:41160,instanceMatrixBytes:320*64,sourceTextures:3,minimumClearance,maximumRelief,outline,placements,
    source:base+'leaves.gltf',policy:'one bounded irregular root patch; six intact native existing TreeSmall02 leaf surfaces, exact attributes/PBR/scale; rigid placement only; remove both bark props; exact92supported log and208trees/240ferns/collision/terrain/light; fresh green leaf litter, not dead humus'};
}
