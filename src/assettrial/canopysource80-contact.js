import * as THREE from 'three';
import {createTerrainEnvelope} from '../world/collision.js';

// Weld UV/normal splits only for measuring the acquired open boundary.
// The rendered source geometry, UVs and materials are never modified.
export function rim80(geometry,root=false){
  const p=geometry.attributes.position,index=geometry.index,vertices=[],ids=[],weld=new Map(),edges=new Map();
  for(let i=0;i<p.count;i++){
    const v=new THREE.Vector3().fromBufferAttribute(p,i),key=v.toArray().map(x=>Math.round(x*1e5)).join(',');
    if(!weld.has(key)){weld.set(key,vertices.length);vertices.push(v);}ids.push(weld.get(key));
  }
  for(let i=0;i<(index?.count??p.count);i+=3)for(let k=0;k<3;k++){
    let a=ids[index?index.getX(i+k):i+k],b=ids[index?index.getX(i+(k+1)%3):i+(k+1)%3];
    if(a>b)[a,b]=[b,a];const key=a+','+b;edges.set(key,(edges.get(key)??0)+1);
  }
  let points=[...new Set([...edges].filter(([,n])=>n===1).flatMap(([key])=>key.split(',').map(Number)))].map(i=>vertices[i]);
  if(root){
    const sorted=points.map(v=>v.y).sort((a,b)=>a-b);let gap=0,cut=Infinity;
    for(let i=1;i<sorted.length;i++)if(sorted[i]-sorted[i-1]>gap){gap=sorted[i]-sorted[i-1];cut=sorted[i-1];}
    geometry.computeBoundingBox();
    if(gap<(geometry.boundingBox.max.y-geometry.boundingBox.min.y)*.1)throw Error('Native80 root rim must be separated from the upper trunk opening');
    points=points.filter(v=>v.y<=cut);
  }
  if(points.length<3)throw Error('Native80 requires an acquired open mesh rim');
  return points;
}
export function seat80(rim,matrix,floor,clearance=.025){
  let delta=Infinity,before=-Infinity;const p=new THREE.Vector3();
  for(const v of rim){
    p.copy(v).applyMatrix4(matrix);const gap=p.y-floor(p);
    if(!Number.isFinite(gap))throw Error('Native80 rim lies outside actual terrain');
    delta=Math.min(delta,-gap-clearance);before=Math.max(before,gap);
  }
  return {delta,before,after:before+delta,rimVertices:rim.length};
}
const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
export function createContact80({terrain,rocks,group,resources,state}){
  const envelope=createTerrainEnvelope(terrain),floor=p=>envelope.floor(new THREE.Vector3(p.x,-Infinity,p.z),0);
  group.updateWorldMatrix(true,true);
  const batches=group.children.filter(o=>o.isInstancedMesh&&o.name.startsWith('woodland69-shared-author-'));
  const trunk=batches.find(o=>o.material.name==='fir_tree_01_trunk_b');
  if(batches.length!==4||!trunk||state.woodland74.actors.length!==200)throw Error('Native80 requires all200complete native trees');
  const rim=rim80(trunk.geometry,true),matrix=new THREE.Matrix4(),seats=[];
  for(let i=0;i<trunk.count;i++){
    trunk.getMatrixAt(i,matrix);const seat=seat80(rim,matrix.clone().premultiply(trunk.matrixWorld),floor);
    for(const batch of batches){batch.getMatrixAt(i,matrix);matrix.elements[13]+=seat.delta;batch.setMatrixAt(i,matrix);}
    const actor=state.woodland74.actors[i];actor.native[13]+=seat.delta;actor.rootY+=seat.delta;
    seats.push({kind:'native',index:actor.index,...seat});
  }
  for(const batch of batches){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();}
  const nearRims=new Map();
  for(const wrapper of group.children.filter(o=>o.isGroup)){
    let mesh;wrapper.traverse(o=>{if(o.isMesh&&o.material?.name==='fir_tree_01_trunk_b')mesh=o;});if(!mesh)continue;
    if(!nearRims.has(mesh.geometry))nearRims.set(mesh.geometry,rim80(mesh.geometry,true));
    const seat=seat80(nearRims.get(mesh.geometry),mesh.matrixWorld,floor);wrapper.position.y+=seat.delta;
    const p=state.placements.find(p=>p.kind.includes('fir')&&p.x===wrapper.position.x&&p.z===wrapper.position.z);
    if(!p)throw Error('Native80 near root has no placement owner');p.y+=seat.delta;seats.push({kind:'near',x:p.x,z:p.z,...seat});
  }
  // Use the existing complete CC0 boulder, not a generated ring/ground apron.
  // Small clasts follow sampled scan/terrain contacts, displaced downhill.
  let source;rocks.traverse(o=>{if(!source&&o.isMesh)source=o;});
  const geometry=source.geometry,material=source.material,rockRim=rim80(geometry);
  geometry.computeBoundingBox();const size=geometry.boundingBox.getSize(new THREE.Vector3()),contacts=state.woodland79.contacts;
  const count=Math.min(24,contacts.length),debris=new THREE.InstancedMesh(geometry,material,count),placements=[];
  debris.name='woodland80-native-contact-clasts';resources.add(debris);
  for(let i=0;i<count;i++){
    const contact=contacts[Math.floor(i*contacts.length/count)],q=new THREE.Vector3(contact.x,0,contact.z);
    const dx=floor(new THREE.Vector3(q.x+.25,0,q.z))-floor(new THREE.Vector3(q.x-.25,0,q.z));
    const dz=floor(new THREE.Vector3(q.x,0,q.z+.25))-floor(new THREE.Vector3(q.x,0,q.z-.25));
    const downhill=new THREE.Vector3(-dx,0,-dz).normalize(),distance=.25+hash(i+19)*1.25;
    q.addScaledVector(downhill,distance);
    const scale=(.35+hash(i+71)*.5)/Math.max(size.x,size.z),yaw=hash(i+43)*Math.PI*2;
    const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-dx/.5,1,-dz/.5).normalize());
    rotation.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw));
    matrix.compose(q,rotation,new THREE.Vector3().setScalar(scale));
    const seat=seat80(rockRim,matrix,floor);matrix.elements[13]+=seat.delta;debris.setMatrixAt(i,matrix);
    placements.push({contact,x:q.x,z:q.z,scale,yaw,...seat});
  }
  debris.instanceMatrix.needsUpdate=true;debris.computeBoundingSphere();group.add(debris);
  const triangles=count*(geometry.index?.count??geometry.attributes.position.count)/3;state.triangles+=triangles;
  state.woodland80={seats,clasts:placements,clastTriangles:triangles,instanceMatrixBytes:count*64,
    borrowedGeometry:geometry.uuid,borrowedMaterial:material.uuid,
    policy:'replace origin/lowest-tip root assignment with complete native open-rim seating against rendered terrain;24complete acquired boulder clasts along actual downhill rock contacts; no geometry cutting, halos, terrain displacement or collision change'};
}
