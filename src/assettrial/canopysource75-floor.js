import * as THREE from 'three';

export const FLOOR75={minX:-7,maxX:57,minZ:546,maxZ:603};
const beds=[[[5,578],[19,580],[29,579],[43,576],[48,586]],
  [[19,580],[14,568],[12,557]],[[29,579],[33,566],[34,553]],[[19,580],[24,584],[29,579]]];
export function floorCoverage75(x,z,contacts=[]){
  let d=Infinity;
  for(const line of beds)for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],[bx,bz]=line[i],dx=bx-ax,dz=bz-az;
    const t=THREE.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
    d=Math.min(d,Math.hypot(x-ax-t*dx,z-az-t*dz));
  }
  for(const p of contacts)d=Math.min(d,Math.hypot(x-p.x,z-p.z)*1.7);
  const edge=Math.min(x-FLOOR75.minX,FLOOR75.maxX-x,z-FLOOR75.minZ,FLOOR75.maxZ-z);
  const breakup=.6*Math.sin(x*.93+Math.sin(z*.57))+.4*Math.sin(z*1.7+x*.41);
  const soil=(1-THREE.MathUtils.smoothstep(d+breakup,2.8,7.4))*THREE.MathUtils.smoothstep(edge,0,3);
  const litter=soil*(.12+.22*(.5+.5*Math.sin(x*.71+z*.49)))*(1-THREE.MathUtils.smoothstep(d,1.3,5.5));
  return {soil:soil*.62,litter};
}
export function rockContacts75(rocks,heightAt){
  const contacts=[],point=new THREE.Vector3(),bounds=new THREE.Box3();
  rocks?.updateWorldMatrix(true,true);
  rocks?.traverse(mesh=>{
    if(!mesh.isMesh)return;
    bounds.setFromObject(mesh);
    if(bounds.max.x<FLOOR75.minX||bounds.min.x>FLOOR75.maxX||bounds.max.z<FLOOR75.minZ||bounds.min.z>FLOOR75.maxZ)return;
    const p=mesh.geometry.attributes.position,index=mesh.geometry.index,vertices=new Map();
    const vertex=id=>{
      if(!vertices.has(id)){point.fromBufferAttribute(p,id).applyMatrix4(mesh.matrixWorld);
        vertices.set(id,{x:point.x,y:point.y,z:point.z,d:point.y-heightAt(point.x,point.z)});}
      return vertices.get(id);
    };
    for(let i=0;i<(index?.count??p.count);i+=3){
      const v=[0,1,2].map(k=>vertex(index?index.getX(i+k):i+k));
      for(let k=0;k<3;k++){
        const a=v[k],b=v[(k+1)%3];if((a.d<0)===(b.d<0))continue;
        const t=a.d/(a.d-b.d),x=THREE.MathUtils.lerp(a.x,b.x,t),z=THREE.MathUtils.lerp(a.z,b.z,t);
        if(x<FLOOR75.minX+2||x>FLOOR75.maxX-2||z<FLOOR75.minZ+2||z>FLOOR75.maxZ-2)continue;
        if(contacts.every(q=>Math.hypot(q.x-x,q.z-z)>1.7))contacts.push({x,z});
      }
    }
  });
  return contacts;
}
export function floorGeometry75(terrain,tile){
  const source=terrain.geometry,p=source.attributes.position,n=source.attributes.normal;
  const positions=[],normals=[],uv=[],uv1=[];
  for(let i=0;i<source.index.count;i+=3){
    const ids=[0,1,2].map(k=>source.index.getX(i+k)),xs=ids.map(id=>p.getX(id)),zs=ids.map(id=>p.getZ(id));
    if(Math.max(...xs)<FLOOR75.minX||Math.min(...xs)>FLOOR75.maxX||Math.max(...zs)<FLOOR75.minZ||Math.min(...zs)>FLOOR75.maxZ)continue;
    for(const id of ids){
      const x=p.getX(id),z=p.getZ(id);
      positions.push(x,p.getY(id),z);normals.push(n.getX(id),n.getY(id),n.getZ(id));uv.push(x/tile,-z/tile);
      uv1.push((x-FLOOR75.minX)/(FLOOR75.maxX-FLOOR75.minX),(z-FLOOR75.minZ)/(FLOOR75.maxZ-FLOOR75.minZ));
    }
  }
  if(!positions.length)throw Error('Woodland75 requires intersecting original terrain triangles');
  const geometry=new THREE.BufferGeometry();
  for(const [key,array,size] of [['position',positions,3],['normal',normals,3],['uv',uv,2],['uv1',uv1,2]])
    geometry.setAttribute(key,new THREE.Float32BufferAttribute(array,size));
  return geometry;
}
export function createFloor75({terrain,maps,fern,rocks,group,resources,heightAt,state}){
  const details=new THREE.Group();details.name='woodland75-floor-detail';group.add(details);
  const size=256,layers=[],contacts=rockContacts75(rocks,heightAt);
  for(const [channel,asset,tile,order] of [['soil','grass_path_2',1,2],['litter','forest_floor',2.1,3]]){
    const data=new Uint8Array(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const a=Math.round(255*floorCoverage75(FLOOR75.minX+x/(size-1)*(FLOOR75.maxX-FLOOR75.minX),
        FLOOR75.minZ+y/(size-1)*(FLOOR75.maxZ-FLOOR75.minZ),contacts)[channel]),i=(y*size+x)*4;
      data[i]=data[i+1]=data[i+2]=a;data[i+3]=255;
    }
    const alpha=new THREE.DataTexture(data,size,size);resources.add(alpha);
    alpha.channel=1;alpha.magFilter=alpha.minFilter=THREE.LinearFilter;alpha.needsUpdate=true;
    const geometry=floorGeometry75(terrain,tile);resources.add(geometry);
    const m=maps[asset],material=new THREE.MeshStandardMaterial({map:m[0],normalMap:m[1],aoMap:m[2],
      roughnessMap:m[2],metalnessMap:m[2],alphaMap:alpha,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-order,polygonOffsetUnits:-order});
    material.name='woodland75-'+channel;resources.add(material);
    const mesh=new THREE.Mesh(geometry,material);mesh.name=material.name;
    mesh.matrix.copy(terrain.matrix);mesh.matrixAutoUpdate=false;details.add(mesh);
    layers.push({channel,asset,tile,triangles:geometry.attributes.position.count/3,maskBytes:data.byteLength});
  }
  // Share all native fern geometry/maps. Only four instance buffers are new.
  fern.updateMatrixWorld(true);const sources=[];fern.traverse(o=>{if(o.isMesh)sources.push(o);});
  const points=[];
  for(let i=0;i<192;i++){
    const line=beds[i%beds.length],segment=Math.floor(i/beds.length)%(line.length-1);
    const [a,b]=[line[segment],line[segment+1]],t=((i*.61803398875)%1),angle=i*2.399963;
    const contact=i>=96&&contacts.length?contacts[(i-96)%contacts.length]:null;
    const x=contact?contact.x+Math.cos(angle)*.7:THREE.MathUtils.lerp(a[0],b[0],t)+Math.cos(angle)*(1.3+(i%5)*.45);
    const z=contact?contact.z+Math.sin(angle)*.7:THREE.MathUtils.lerp(a[1],b[1],t)+Math.sin(angle)*(1.3+(i%5)*.45);
    points.push({x,z,y:heightAt(x,z)-.035,yaw:angle,scale:.95+(i%7)*.1,rockContact:!!contact});
  }
  let fernTriangles=0;
  for(let k=0;k<sources.length;k++){
    const source=sources[k],selected=points.filter((_,i)=>i%sources.length===k);
    const batch=new THREE.InstancedMesh(source.geometry,source.material,selected.length);resources.add(batch);
    batch.name='woodland75-native-fern-'+k;
    const bounds=new THREE.Box3().setFromObject(source);
    for(const [j,p] of selected.entries()){
      const m=new THREE.Matrix4().compose(new THREE.Vector3(p.x,p.y-bounds.min.y*p.scale,p.z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p.yaw),new THREE.Vector3().setScalar(p.scale));
      batch.setMatrixAt(j,m.multiply(source.matrixWorld));
    }
    batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();details.add(batch);
    fernTriangles+=selected.length*(source.geometry.index?.count??source.geometry.attributes.position.count)/3;
  }
  const triangles=fernTriangles+layers.reduce((s,l)=>s+l.triangles,0);state.triangles+=triangles;
  state.woodland75={bounds:FLOOR75,beds,contacts,layers,plants:points.length,placements:points,fernBatches:sources.length,
    extraTriangles:triangles,fernTriangles,instanceMatrixBytes:points.length*64,
    policy:'connected soil/litter on exact original terrain triangles; standard PBR alphaMap, no new shader; native shared fern understory; original200-tree74 patch unchanged'};
}
