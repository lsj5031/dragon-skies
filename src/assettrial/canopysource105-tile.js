import * as THREE from 'three';
import {createContacts103} from './canopysource103-contact.js';
import {PATCH74} from './canopysource74-patch.js';

// Keep the scan's valid authored UV charts, not the unrelated104 model atlas.
// Convert their measured world/UV area ratio to the publisher's27m tile.
export function metricRepeat105(mesh,tileMeters=27){
  const p=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv,index=mesh.geometry.index;
  if(!p||!uv||!index||!(tileMeters>0))throw Error('105 requires indexed authored UVs and a physical tile size');
  mesh.updateWorldMatrix(true,false);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();let worldArea=0,uvArea=0;
  for(let i=0;i<index.count;i+=3){
    const x=index.getX(i),y=index.getX(i+1),z=index.getX(i+2);
    const area=Math.abs((uv.getX(y)-uv.getX(x))*(uv.getY(z)-uv.getY(x))-(uv.getY(y)-uv.getY(x))*(uv.getX(z)-uv.getX(x)))/2;
    if(!area)continue;
    a.fromBufferAttribute(p,x).applyMatrix4(mesh.matrixWorld);
    b.fromBufferAttribute(p,y).applyMatrix4(mesh.matrixWorld);
    c.fromBufferAttribute(p,z).applyMatrix4(mesh.matrixWorld);
    worldArea+=b.sub(a).cross(c.sub(a)).length()/2;uvArea+=area;
  }
  const repeat=Math.sqrt(worldArea/uvArea)/tileMeters;
  if(!Number.isFinite(repeat)||repeat<=0)throw Error('105 invalid world/UV area');
  return {repeat,tileMeters,worldArea,uvArea};
}

export function ownTile105(rocks,maps,resources){
  const roots=rocks?.children.filter(o=>o.position.x>=PATCH74.minX&&o.position.x<=PATCH74.maxX&&o.position.z>=PATCH74.minZ&&o.position.z<=PATCH74.maxZ)??[],records=[];
  for(const root of roots)root.traverse(mesh=>{if(mesh.isMesh)records.push({mesh,original:mesh.material,mapping:metricRepeat105(mesh)});});
  if(roots.length!==2||records.length!==2||maps.length!==3||maps.some(t=>t.image?.width!==1024||t.image?.height!==1024))throw Error('105 requires two original coastal solids and three decoded official1K tile maps');
  records.forEach((record,i)=>{
    const local=maps.map(t=>i?t.clone():t);
    for(const t of local){resources.add(t);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.setScalar(record.mapping.repeat);t.anisotropy=8;t.needsUpdate=true;}
    const [map,normalMap,arm]=local;
    record.material=new THREE.MeshStandardMaterial({name:'woodland105-tileable-rock-face-03',map,normalMap,roughnessMap:arm,aoMap:arm,metalness:0,roughness:1,side:record.original.side});
    resources.add(record.material);
  });
  const state={roots:2,meshes:2,sourceMaterial:'rock_face_03',showing:false,extraTriangles:0,extraGeometryBytes:0,sourceImages:3,textureObjects:6,
    mappings:records.map(r=>r.mapping),policy:'103 baseline; original warm brown CC0 tileable cliff PBR, area-metric native27m UV repeat, standard Three material only;26small rocks retain native atlas',
    limitation:'original UV-chart seams and local unwrap distortion remain; area-derived scale is a surface-average, not seam-free world-space projection; retained coastal silhouette/contact unchanged'};
  let disposed=false;
  const show=on=>{if(disposed&&on)return;for(const r of records)r.mesh.material=on?r.material:r.original;state.showing=!!on;};
  return {state,show,dispose(){if(disposed)return;show(false);disposed=true;}};
}

export async function loadRockMaps105(args){
  const maps=await Promise.all(['diff','nor_gl','arm'].map(async channel=>{
    const data=await args.bytes(new URL(`../rendering/assets/rock_face_03_${channel}_1k.jpg`,import.meta.url).href);
    const url=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}));args.urls.add(url);
    const map=await new THREE.TextureLoader().loadAsync(url);args.resources.add(map);args.guard();
    if(channel==='diff')map.colorSpace=THREE.SRGBColorSpace;return map;
  }));
  args.guard();
  return maps;
}

export async function createTile105(args){
  await createContacts103(args);
  const maps=await loadRockMaps105(args);
  const owner=ownTile105(args.rocks,maps,args.resources),base=args.state.woodland103;
  delete args.state.woodland103;
  args.state.woodland105={...base,coherence:owner.state,triangleDeltaFrom103:0,policy:owner.state.policy};
  delete args.state.woodland105.triangleDeltaFrom102;
  return owner;
}
