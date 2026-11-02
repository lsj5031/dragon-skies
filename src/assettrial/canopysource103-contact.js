import * as THREE from 'three';
import {createCover100,rockAnchors100} from './canopysource100-cover.js';
import {areaPlan102} from './canopysource102-areas.js';
import {triangleSampler97} from './canopysource97-understory.js';

export function seatRock103(mesh,{x,z,yaw,width},height){
  const bounds=mesh.geometry.boundingBox??(mesh.geometry.computeBoundingBox(),mesh.geometry.boundingBox);
  const size=bounds.getSize(new THREE.Vector3()),scale=width/Math.max(size.x,size.z);
  const matrix=new THREE.Matrix4().compose(new THREE.Vector3(x,0,z),mesh.quaternion.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw)),new THREE.Vector3().setScalar(scale));
  matrix.fromArray(new Float32Array(matrix.elements));
  const p=mesh.geometry.attributes.position,v=new THREE.Vector3();let y=-Infinity;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);y=Math.max(y,height(v.x,v.z)-v.y);}
  const burial=Math.min(.16,size.y*scale*.18);matrix.elements[13]=Math.fround(y-burial);
  let minimum=Infinity,maximum=-Infinity,below=0,above=0;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);const gap=v.y-height(v.x,v.z);minimum=Math.min(minimum,gap);maximum=Math.max(maximum,gap);if(gap<0)below++;else above++;}
  if(!below||!above||maximum>1.05)return null;
  return {matrix,metrics:{x:matrix.elements[12],z:matrix.elements[14],y:matrix.elements[13],yaw,width,scale,burial,minimum,maximum,below,above}};
}

export async function createContacts103(args){
  const {loader,bytes,own,guard,urls,resources,group,state,terrain,rocks}=args,height=triangleSampler97(terrain);
  const base='/woodland103/rock_moss_set_02/',json=JSON.parse(new TextDecoder().decode(await bytes(base+'rock_moss_set_02_1k.gltf')));
  await Promise.all([...json.buffers,...json.images].map(async item=>{
    const data=await bytes(base+item.uri),url=URL.createObjectURL(new Blob([data],{type:item.uri.endsWith('.bin')?'application/octet-stream':'image/jpeg'}));urls.add(url);item.uri=url;
  }));
  guard();const source=await loader.parseAsync(JSON.stringify(json),'');own(source.scene);guard();
  const variants=source.scene.children.filter(o=>o.isMesh);if(variants.length!==7)throw Error('103 requires seven intact authored pine-forest rock forms');
  if(variants.some(o=>!o.material.map?.image||!o.material.normalMap?.image||!o.material.roughnessMap?.image))throw Error('103 requires complete decoded original PBR maps');
  const assembly=new THREE.Group();assembly.name='woodland103-pine-forest-contact';group.add(assembly);
  const anchors=rockAnchors100(rocks,height),placements=[],rejected=[],depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});resources.add(depth);
  const candidates=anchors.map((a,i)=>({x:a.x+a.nx*.45,z:a.z+a.nz*.45,yaw:i*2.399963,width:.9+(i%4)*.18,variant:i%7,role:'actual-rock-foot'}));
  candidates.push(...[[17.3,581.1],[19.9,581.4],[20.2,578.9]].map(([x,z],i)=>({x,z,yaw:i*2.1,width:.8+i*.15,variant:i+4,role:'root-flank'})));
  for(const candidate of candidates){
    if(Math.hypot(candidate.x-38,candidate.z-604)<8)continue;
    const source=variants[candidate.variant],mesh=new THREE.Mesh(source.geometry,source.material),placed=seatRock103(mesh,candidate,height);
    if(!placed){rejected.push(candidate);continue;}
    mesh.name='woodland103-rock-'+candidate.variant+'-'+placements.length;mesh.matrixAutoUpdate=false;mesh.matrix.copy(placed.matrix);
    mesh.customDepthMaterial=depth;mesh.castShadow=mesh.receiveShadow=true;assembly.add(mesh);
    placements.push({...placed.metrics,variant:candidate.variant,role:candidate.role,triangles:mesh.geometry.index.count/3});
  }
  assembly.updateWorldMatrix(true,true);const footprints=assembly.children.map(o=>new THREE.Box3().setFromObject(o).expandByScalar(.12));
  const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);rocks?.updateWorldMatrix(true,true);
  const plan=areaPlan102((x,z)=>{if(!rocks)return false;ray.set(new THREE.Vector3(x,1000,z),down);return ray.intersectObject(rocks,true).some(h=>h.point.y>height(x,z)+.12);});
  // No density refill: retain102 coordinates/forms; subtract only new solid-looking contact footprints.
  const ferns=plan.ferns.filter(p=>!footprints.some(b=>p.x>b.min.x&&p.x<b.max.x&&p.z>b.min.z&&p.z<b.max.z));
  createCover100({...args,placements101:ferns,assemblyName:'woodland103-native-low-cover',meshPrefix:'woodland103-cover-'});
  const cover=state.woodland100;delete state.woodland100;
  for(const key of ['removed99Plants','removed99Triangles','triangleDeltaFrom99'])delete cover[key];
  cover.policy='retain102 native fern coordinates/forms; subtract only contact footprints with no refill; original rigid seating/MASK/PBR and .7m support limit';
  const rockTriangles=placements.reduce((n,p)=>n+p.triangles,0),addedTriangles=cover.addedTriangles+rockTriangles;
  if(addedTriangles>1051433||!placements.length)throw Error('103 physical transition exceeds102 cost or has no contact');
  state.triangles+=rockTriangles;
  state.woodland103={cover,contacts:{source:base,placements,rejected,meshes:placements.length,variants:7,addedTriangles:rockTriangles,alphaTriangles:0,sourceTextures:3,maximumHeight:Math.max(...placements.map(p=>p.maximum)),policy:'intact source forms, uniform width scaling/yaw,18% source-height terrain burial, actual indexed terrain; no sculpt/tint/collider'},
    plants:cover.plants,batches:cover.batches+placements.length,addedTriangles,alphaTriangles:cover.alphaTriangles,triangleDeltaFrom102:addedTriangles-1051433,
    removed102Shrubs:11,removed102ShrubTriangles:356161,fernCandidatesRemovedAtContact:plan.ferns.length-ferns.length,maximumAbsoluteContactGap:cover.maximumAbsoluteContactGap,newSolidObstacles:0,
    policy:'remove arid Karoo shrub assignment; one Pine Forest source talus/root-flank physical material bridge;102fern plan minus contact footprints,96floor/208trees/240baselineferns/log/collision/warmhero unchanged; pass-through inspection art'};
}
