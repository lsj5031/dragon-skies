import * as THREE from 'three';

const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};

// Relocate existing authored plants, not a grass generator or a new density layer.
export function createBoundary90({group,state,heightAt,field,bounds,rocks}){
  const details=group.getObjectByName('woodland79-floor-detail');
  const batches=details?.children.filter(o=>o.isInstancedMesh)??[];
  const previous=state.woodland79.placements;
  if(previous.length!==192||batches.reduce((s,b)=>s+b.count,0)!==192)
    throw Error('Boundary90 requires the existing192fern instances');
  const roots=state.placements.filter(p=>p.kind.includes('fir'));
  const rockBoxes=[];rocks?.updateMatrixWorld(true);
  rocks?.traverse(o=>{if(o.isMesh)rockBoxes.push(new THREE.Box3().setFromObject(o));});
  const data=field.image.data,size=field.image.width;
  const support=(x,z)=>{
    const ix=Math.round((x-bounds.minX)/(bounds.maxX-bounds.minX)*(size-1));
    const iz=Math.round((z-bounds.minZ)/(bounds.maxZ-bounds.minZ)*(size-1));
    return ix<0||iz<0||ix>=size||iz>=size?0:data[(iz*size+ix)*4]/255;
  };
  const selected=[];
  for(let i=0;i<16000&&selected.length<144;i++){
    const x=-5+hash(i+1901)*65,z=575+hash(i+9011)*38,y=heightAt(x,z),density=support(x,z);
    if(density<.16||density>.72||roots.some(p=>Math.hypot(x-p.x,z-p.z)<4))continue;
    if(rockBoxes.some(b=>x>b.min.x-.3&&x<b.max.x+.3&&z>b.min.z-.3&&z<b.max.z+.3&&b.max.y>y+.15))continue;
    const gap=.8+hash(i+7801)*.9;
    if(selected.some(p=>Math.hypot(p.x-x,p.z-z)<gap))continue;
    selected.push({x,z,y,support:density});
  }
  if(selected.length!==144)throw Error('Boundary90 sparse placement budget unavailable');
  const placements=previous.map(p=>({...p})),matrix=new THREE.Matrix4();let moved=0;
  for(let i=0;i<192;i++){
    if(i%4===0)continue;
    const old=previous[i],next=selected[moved++],batch=batches[i%batches.length],j=Math.floor(i/batches.length);
    batch.getMatrixAt(j,matrix);
    matrix.elements[12]+=next.x-old.x;matrix.elements[13]+=next.y-heightAt(old.x,old.z);matrix.elements[14]+=next.z-old.z;
    batch.setMatrixAt(j,matrix);
    placements[i]={...old,x:next.x,y:old.y+next.y-heightAt(old.x,old.z),z:next.z,support:next.support};
  }
  for(const batch of batches){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();batch.computeBoundingBox();}
  state.woodland90={trees:208,ferns:240,relocatedFerns:moved,retainedInstancedFerns:48,retainedNearFerns:48,
    addedTriangles:0,addedGeometryBytes:0,addedTextureBytes:0,addedInstanceBytes:0,placements,
    source:'/forestasset63/fern_02/fern_02_1k.gltf',
    policy:'144existing authored Fern02 relocated from base-only assignment into sparse irregular front ecotone; exact source geometry/material/scale/yaw,89terrain and88shadow owner; no grass claim or density addition'};
}
