import * as THREE from 'three';

function seat(mesh,{x,z,yaw,roll=0,pitch=0},heightAt){
  const wrapper=new THREE.Group();wrapper.name='woodland92-supported-module';
  const e=.5,n=new THREE.Vector3(heightAt(x-e,z)-heightAt(x+e,z),2*e,heightAt(x,z-e)-heightAt(x,z+e)).normalize();
  wrapper.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),n)
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),pitch))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),roll));
  mesh.position.set(0,0,0);wrapper.position.set(x,0,z);wrapper.add(mesh);wrapper.updateMatrixWorld(true);
  const p=mesh.geometry.attributes.position,v=new THREE.Vector3();let y=-Infinity;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);y=Math.max(y,heightAt(v.x,v.z)-v.y);}
  wrapper.position.y=y;wrapper.updateMatrixWorld(true);
  const bins=Array.from({length:6},()=>({minimum:Infinity,contactVertices:0}));let contactVertices=0,min=Infinity,max=0;
  const contactBounds=new THREE.Box3();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);const gap=v.y-heightAt(v.x,v.z),sx=p.getX(i);min=Math.min(min,gap);max=Math.max(max,gap);
    if(gap<.06){contactVertices++;contactBounds.expandByPoint(v);}
    if(sx>-1.5&&sx<1.5){const b=bins[Math.min(5,Math.floor((sx+1.5)/.5))];b.minimum=Math.min(b.minimum,gap);if(gap<.06)b.contactVertices++;}
  }
  return {wrapper,metrics:{x,z,y,yaw,roll,pitch,minimumClearance:min,maximumClearance:max,contactVertices,
    bodyRegions:bins,contactBounds:{min:contactBounds.min.toArray(),max:contactBounds.max.toArray()}}};
}

export async function createSupport92({loader,bytes,own,guard,urls,resources,group,state,heightAt}){
  const assembly=group.getObjectByName('woodland91-authored-litter'),logs=assembly.children;
  if(logs.length!==2)throw Error('Support92 requires direct91 two-log assignment');
  const log=logs[0].children[0];assembly.clear();state.triangles-=83128;
  const supported=seat(log,{x:22.4,z:583,yaw:-.2,roll:3.87,pitch:.1},heightAt);
  assembly.add(supported.wrapper);
  const base='/woodland92/bark_debris_01/',json=JSON.parse(new TextDecoder().decode(await bytes(base+'bark_debris_01_1k.gltf')));
  await Promise.all([...json.buffers,...json.images].map(async item=>{
    const data=await bytes(base+item.uri),url=URL.createObjectURL(new Blob([data],{type:item.uri.endsWith('.bin')?'application/octet-stream':'image/jpeg'}));urls.add(url);item.uri=url;
  }));
  guard();const asset=await loader.parseAsync(JSON.stringify(json),'');own(asset.scene);guard();
  const pieces=[];asset.scene.traverse(o=>{if(o.isMesh)pieces.push(o);});
  if(pieces.length!==4||!pieces[0].material.map?.image||!pieces[0].material.normalMap?.image||!pieces[0].material.roughnessMap?.image)
    throw Error('Support92 requires four authored bark variants and decoded native PBR maps');
  const selected=[pieces[0],pieces[3]],depth=log.customDepthMaterial,placements=[supported.metrics];let triangles=0,geometryBytes=0;
  for(const [i,source] of pieces.entries())if(i===1||i===2){resources.delete(source.geometry);source.geometry.dispose();}
  for(const [i,source] of selected.entries()){
    const mesh=source.clone();mesh.customDepthMaterial=depth;
    const geometry=mesh.geometry;triangles+=(geometry.index?.count??geometry.attributes.position.count)/3;
    geometryBytes+=Object.values(geometry.attributes).reduce((s,a)=>s+a.array.byteLength,0)+(geometry.index?.array.byteLength??0);
    const placed=seat(mesh,i?{x:23.65,z:584.2,yaw:1.4}:{x:20.45,z:582.8,yaw:.3},heightAt);assembly.add(placed.wrapper);placements.push(placed.metrics);
  }
  if(triangles!==79722)throw Error('Support92 authored component budget mismatch');
  state.triangles+=triangles;
  state.woodland91.supersededBy92=true;
  state.woodland92={modules:3,logs:1,barkPieces:2,removedLogTriangles:83128,barkTriangles:triangles,
    triangleDeltaFrom91:triangles-83128,addedBarkGeometryBytes:geometryBytes,addedTextures:3,placements,
    supportRegionTolerance:.06,source:'/woodland92/bark_debris_01/bark_debris_01_1k.gltf',
    policy:'remove perched second log; rigidly roll/pitch intact first log to broad separated body support; two intact native authored bark fragments; exact tree/fern/terrain/shadow/collision ownership; woody litter, not leaf/humus simulation'};
}
