import * as THREE from 'three';
import {createTerrainEnvelope} from '../world/collision.js';
import {rim80} from './canopysource80-contact.js';

function baseHeight(x,z,rim){
  const nearest=[];
  for(const p of rim){
    const d=(x-p.x)**2+(z-p.z)**2;
    if(d<1e-12)return p.y;
    if(nearest.length<4||d<nearest.at(-1).d){nearest.push({d,y:p.y});nearest.sort((a,b)=>a.d-b.d);if(nearest.length>4)nearest.pop();}
  }
  let sum=0,weight=0;for(const p of nearest){const w=1/p.d;sum+=p.y*w;weight+=w;}return sum/weight;
}
export function partitionRoot81(source){
  const p=source.attributes.position,index=source.index,rim=rim80(source,true),top=1;
  const high=[],low=[],ids=[],mapping=new Map();
  for(let i=0;i<index.count;i+=3){
    const tri=[0,1,2].map(k=>index.getX(i+k));
    if(tri.some(id=>p.getY(id)<top))for(const id of tri){if(!mapping.has(id)){mapping.set(id,ids.length);ids.push(id);}low.push(mapping.get(id));}
    else high.push(...tri);
  }
  if(!low.length||!high.length)throw Error('Root81 requires original lower and upper trunk triangles');
  const upper=new THREE.BufferGeometry(),lower=new THREE.BufferGeometry();
  for(const [name,a] of Object.entries(source.attributes)){
    upper.setAttribute(name,a);
    const values=[];for(const id of ids)for(let k=0;k<a.itemSize;k++)values.push(a.getComponent(id,k));
    lower.setAttribute(name,new THREE.Float32BufferAttribute(values,a.itemSize,a.normalized));
  }
  upper.setIndex(high);lower.setIndex(low);
  const base=ids.map(id=>baseHeight(p.getX(id),p.getZ(id),rim));
  return {upper,lower,base,rim,top,fadeStart:Math.max(...rim.map(p=>p.y))+.02,sourceIds:ids,
    originalTriangles:index.count/3,lowerTriangles:low.length/3,upperTriangles:high.length/3};
}
export function adaptRoot81(template,matrix,floor){
  const geometry=template.lower.clone(),p=geometry.attributes.position,original=template.lower.attributes.position;
  const inverse=matrix.clone().invert(),point=new THREE.Vector3(),base=new THREE.Vector3();
  let maximumDisplacement=0,flareVertices=0,maximumFlareHeight=0;
  for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(original,i);const y=point.y,weight=1-THREE.MathUtils.smoothstep(y,template.fadeStart,template.top);
    base.set(point.x,template.base[i],point.z).applyMatrix4(matrix);point.applyMatrix4(matrix);
    const ground=floor(point),shift=weight*(ground-.025-base.y);
    if(!Number.isFinite(shift))throw Error('Root81 requires actual rendered terrain support');
    point.y+=shift;maximumDisplacement=Math.max(maximumDisplacement,Math.abs(shift));
    if(y<.45&&Math.hypot(original.getX(i),original.getZ(i))>.28&&point.y-ground>.025){
      flareVertices++;maximumFlareHeight=Math.max(maximumFlareHeight,point.y-ground);
    }
    if(weight){point.applyMatrix4(inverse);p.setXYZ(i,point.x,point.y,point.z);}
  }
  geometry.computeVertexNormals();
  const normal=geometry.attributes.normal,sourceNormal=template.lower.attributes.normal;
  for(let i=0;i<p.count;i++){
    const t=THREE.MathUtils.smoothstep(original.getY(i),.75,template.top);
    if(t===1){normal.setXYZ(i,sourceNormal.getX(i),sourceNormal.getY(i),sourceNormal.getZ(i));continue;}
    point.fromBufferAttribute(normal,i).lerp(base.fromBufferAttribute(sourceNormal,i),t).normalize();
    normal.setXYZ(i,point.x,point.y,point.z);
  }
  geometry.computeBoundingSphere();
  return {geometry,maximumDisplacement,flareVertices,maximumFlareHeight};
}
export function createRoots81({terrain,group,resources,state}){
  const envelope=createTerrainEnvelope(terrain),floor=p=>envelope.floor(new THREE.Vector3(p.x,-Infinity,p.z),0),templates=new Map(),adaptations=[];
  const templateFor=geometry=>{
    if(!templates.has(geometry)){
      const t=partitionRoot81(geometry);templates.set(geometry,t);resources.add(t.upper);
    }
    return templates.get(geometry);
  };
  const add=(source,matrix,kind,index)=>{
    const template=templateFor(source.geometry),adapted=adaptRoot81(template,matrix,floor);
    const root=new THREE.Mesh(adapted.geometry,source.material);root.name='woodland81-acquired-root-'+kind+'-'+index;
    root.matrix.copy(matrix);root.matrixAutoUpdate=false;group.add(root);resources.add(root.geometry);
    adaptations.push({kind,index,lowerTriangles:template.lowerTriangles,vertices:root.geometry.attributes.position.count,
      maximumDisplacement:adapted.maximumDisplacement,flareVertices:adapted.flareVertices,maximumFlareHeight:adapted.maximumFlareHeight});
  };
  group.updateWorldMatrix(true,true);
  const trunk=group.children.find(o=>o.isInstancedMesh&&o.name.startsWith('woodland69-shared-author-')&&o.material.name==='fir_tree_01_trunk_b');
  if(!trunk||trunk.count!==200)throw Error('Root81 requires all200native tree actors');
  const nativeTemplate=templateFor(trunk.geometry),matrix=new THREE.Matrix4();
  for(let i=0;i<trunk.count;i++){trunk.getMatrixAt(i,matrix);add(trunk,matrix.clone().premultiply(trunk.matrixWorld),'native',i);}
  trunk.geometry=nativeTemplate.upper;trunk.computeBoundingSphere();
  let near=0;
  for(const wrapper of group.children.filter(o=>o.isGroup))wrapper.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material?.name!=='fir_tree_01_trunk_b')return;
    const template=templateFor(mesh.geometry);add(mesh,mesh.matrixWorld,'near',near++);mesh.geometry=template.upper;
  });
  if(near!==8)throw Error('Root81 requires all eight near firs');
  const sourcePartitions=[...templates.values()].map(t=>({original:t.originalTriangles,lower:t.lowerTriangles,upper:t.upperTriangles}));
  for(const t of templates.values())t.lower.dispose();
  state.woodland81={adaptations,sourcePartitions,clasts:0,addedTriangles:0,
    policy:'no global contact translation; exact79upper placements/source attributes, original lower faces conform acquired rim to rendered terrain with preserved source thickness, zero warp at1m, continuous UV/PBR; no80clasts'};
}
