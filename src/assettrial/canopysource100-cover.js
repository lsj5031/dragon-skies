import * as THREE from 'three';
import {triangleSampler97} from './canopysource97-understory.js';

export function coverPlacements100(rockAnchors=[]){
  let seed=100371;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),p=[];
  const roots=[[18.8,580],[28.5,579],[24,584]];
  const add=(x,z,role,cluster)=>{
    if(roots.some(([rx,rz])=>Math.hypot(x-rx,z-rz)<.72)||Math.hypot(x-38,z-604)<2)return;
    p.push({x,z,role,cluster,yaw:random()*Math.PI*2,variant:p.length%4,scale:.95+random()*.25});
  };
  roots.forEach(([x,z],root)=>{
    for(const [lobe,[dx,dz]] of [[-.95,.55],[.7,1.1],[1.25,-.65]].entries())
      for(let i=0;i<7;i++){
        const a=random()*Math.PI*2,r=Math.sqrt(random())*.75;
        add(x+dx+Math.cos(a)*r,z+dz+Math.sin(a)*r,'root-low-fronds',root*3+lobe);
      }
  });
  rockAnchors.forEach((a,cluster)=>{
    for(let i=0;i<5;i++){
      const tangent=(random()-.5)*1.2,out=.25+random()*.7;
      add(a.x+a.nx*out-a.nz*tangent,a.z+a.nz*out+a.nx*tangent,'rock-low-fronds',9+cluster);
    }
  });
  return p;
}

export function rockAnchors100(rocks,height){
  const anchors=[],ray=new THREE.Raycaster(),box=new THREE.Box3(),down=new THREE.Vector3(0,-1,0);
  rocks?.updateWorldMatrix(true,true);
  for(const rock of rocks?.children??[]){
    box.setFromObject(rock);const c=box.getCenter(new THREE.Vector3());
    if(box.isEmpty()||Math.hypot(c.x-24,c.z-584)>70)continue;
    const inside=(x,z)=>{
      ray.set(new THREE.Vector3(x,box.max.y+1,z),down);
      return ray.intersectObject(rock,true).some(h=>h.point.y>height(x,z)+.08);
    };
    if(!inside(c.x,c.z))continue;
    for(const a of [.2,.65,1.25,1.75,2.2,2.7,3.25,3.7,4.3,4.8,5.25,5.8]){
      const nx=Math.cos(a),nz=Math.sin(a);let lo=0,hi=Math.hypot(box.max.x-box.min.x,box.max.z-box.min.z)/2+2;
      for(let i=0;i<12;i++){const r=(lo+hi)/2;if(inside(c.x+nx*r,c.z+nz*r))lo=r;else hi=r;}
      anchors.push({x:c.x+nx*hi,z:c.z+nz*hi,nx,nz});
    }
  }
  return anchors;
}

export function createCover100({fern,terrain,rocks,group,state,resources,placements101=null,assemblyName=null,meshPrefix=null}){
  const height=triangleSampler97(terrain),anchors=placements101?[]:rockAnchors100(rocks,height),placements=placements101??coverPlacements100(anchors);
  const sources=fern.children.filter(o=>o.isMesh),depths=new Map(),batches=new Map(),v=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  if(sources.length!==4)throw Error('Cover100 requires four original Fern02 variants');
  const variants=sources.map(s=>({name:s.name,triangles:s.geometry.index.count/3}));
  let triangles=0,maxContactGap=0,maxHeight=0,sourceSurfaceAreaSquareMeters=0;
  const accepted=[],unsupported101=[];
  const sourceAreas=sources.map(s=>{
    const p=s.geometry.attributes.position,index=s.geometry.index.array,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();let area=0;
    for(let i=0;i<index.length;i+=3){a.fromBufferAttribute(p,index[i]);b.fromBufferAttribute(p,index[i+1]);c.fromBufferAttribute(p,index[i+2]);area+=b.sub(a).cross(c.sub(a)).length()/2;}return area;
  });
  for(const placement of placements){
    const source=sources[placement.variant],p=source.geometry.attributes.position,x=placement.x,z=placement.z;
    const normal=new THREE.Vector3(height(x-.25,z)-height(x+.25,z),.5,height(x,z-.25)-height(x,z+.25)).normalize();
    const rotation=new THREE.Quaternion().setFromUnitVectors(up,normal).multiply(new THREE.Quaternion().setFromAxisAngle(up,placement.yaw)).multiply(source.quaternion);
    const matrix=new THREE.Matrix4().compose(new THREE.Vector3(x,0,z),rotation,new THREE.Vector3().setScalar(placement.scale));
    matrix.fromArray(new Float32Array(matrix.elements));placement.x=matrix.elements[12];placement.z=matrix.elements[14];let y=-Infinity;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);y=Math.max(y,height(v.x,v.z)-v.y);}
    matrix.setPosition(placement.x,y,placement.z);const stored=new THREE.Matrix4().fromArray(new Float32Array(matrix.elements));let gap=Infinity,plantHeight=0;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(stored);const d=v.y-height(v.x,v.z);gap=Math.min(gap,d);plantHeight=Math.max(plantHeight,d);}
    if(placements101&&plantHeight>.7){unsupported101.push({x:placement.x,z:placement.z,height:plantHeight});continue;}
    accepted.push(placement);maxHeight=Math.max(maxHeight,plantHeight);
    placement.y=stored.elements[13];placement.minimumGap=gap;maxContactGap=Math.max(maxContactGap,Math.abs(gap));
    const key=Math.floor(placement.x/16)+','+Math.floor(placement.z/16)+','+placement.variant;
    if(!batches.has(key))batches.set(key,{source,matrices:[]});batches.get(key).matrices.push(stored);
    triangles+=variants[placement.variant].triangles;sourceSurfaceAreaSquareMeters+=sourceAreas[placement.variant]*placement.scale**2;
  }
  if(triangles>=(placements101?1200000:428660)||maxHeight>.7||maxContactGap>.00005)throw Error('Cover exceeds alpha/height/original-triangle contact limit '+JSON.stringify({triangles,maxHeight,maxContactGap}));
  const assembly=new THREE.Group();assembly.name=assemblyName??(placements101?'woodland101-connected-low-cover':'woodland100-native-low-cover');group.add(assembly);
  for(const [key,{source,matrices}] of batches){
    const m=source.material;
    if(!depths.has(m)){
      const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:m.map,alphaMap:m.alphaMap,alphaTest:m.alphaTest,side:m.side});
      depths.set(m,d);resources.add(d);
    }
    const mesh=new THREE.InstancedMesh(source.geometry,m,matrices.length);mesh.name=(meshPrefix??(placements101?'woodland101-cover-':'woodland100-cover-'))+key;
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.customDepthMaterial=depths.get(m);mesh.castShadow=mesh.receiveShadow=true;
    mesh.computeBoundingBox();mesh.computeBoundingSphere();assembly.add(mesh);resources.add(mesh);
  }
  state.triangles+=triangles;
  state.woodland100={source:'/forestasset63/fern_02/fern_02_1k.gltf',variants,plants:accepted.length,clusters:new Set(accepted.map(p=>p.cluster)).size,batches:batches.size,placements:accepted,rockAnchors:anchors,
    addedTriangles:triangles,alphaTriangles:triangles,sourceSurfaceAreaSquareMeters,maximumAbsoluteContactGap:maxContactGap,maximumHeightAboveTerrain:maxHeight,
    removed99Plants:126,removed99Triangles:2037781,triangleDeltaFrom99:triangles-2037781,newSolidObstacles:0,
    policy:'remove upright99 assignment; original low spreading Fern02 variants .95–1.2 uniform size; actual scan-contour rock edges and root lobes; rigid terrain-normal/full-vertex original-triangle seating, no source deformation/soil mats/tint; unchanged96 floor and original240 ferns/gameplay; pass-through',
    alphaPolicy:'original MASK .5 with official alpha PNG and matching owned private depth; source PBR unmodified; alpha triangles/source surface area are not screen overdraw'};
  if(placements101)state.woodland100.unsupported101=unsupported101;
}
