import * as THREE from 'three';
import {createTerrainEnvelope} from '../world/collision.js';

// One live Dragon/controller. Only these two detached, fixed-layout copies
// may be installed in the scene. No speculative producer is ever rendered.
export function createDragonDisplay({dragon,scene,collision,sources,terrain=null}) {
  const d=dragon.instance,f=d.flight,ground=terrain?createTerrainEnvelope(terrain):null;
  const oldVertices=Array.from({length:3},()=>new THREE.Vector3()),newVertices=Array.from({length:3},()=>new THREE.Vector3()),oldCenter=new THREE.Vector3(),newCenter=new THREE.Vector3();
  scene.remove(d.group);
  d._displayGroup=new THREE.Group();
  let ready=false,world=null,slots=null,front=-1,certifiedBounds=null,failed=false,certifiedMeshes=null,certifiedSkin=0;
  // A teleport has no continuous sweep. Certifying the old and new poses as one
  // box makes it span the whole world, so the commit is rejected and the scene
  // stays at the old side. One direct commit breaks that false sweep.
  let directPose=false;
  collision.assetsReady.then(()=>{ready=true;});
  const perf=()=>import.meta.env.DEV?window.__displayStages:null;
  const collect=root=>{const a=[];root.traverse(o=>a.push(o));return a;};
  const bytes=g=>Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)+(g.index?.array.byteLength??0);
  // Certification runs three times per fixed step (gate, commit gate, commit).
  // The result is provably current for that step, so reuse it while every
  // node transform is unchanged; step() clears the cache, so nothing is ever
  // carried across a fixed step and the admission result is identical to the
  // uncached path.
  let inspectKey=null,inspectValue=null;
  // The presentation gate and commit ask the same certification question for
  // one fixed-step pose. Reuse a proven-clear answer; the pose is immutable
  // between them, and any new pose or certified history misses this key.
  let certifyKey=null,certifyOffset=null,certifyDirect=false,certifyMeshes=null;
  function poseKey(){
    const parts=[];
    const walk=o=>{const m=o.matrixWorld.elements;
      for(let i=0;i<16;i++)parts.push(m[i]);
      for(const c of o.children)walk(c);};
    walk(d.group);return parts.join(',');
  }
  function inspect(){
    d.group.updateMatrixWorld(true);
    const key=poseKey();
    if(key===inspectKey)return inspectValue;
    inspectKey=key;inspectValue=inspectUncached();
    return inspectValue;
  }
  function inspectUncached(){
    const nodes=collect(d.group),box=new THREE.Box3(),v=new THREE.Vector3(),meshBounds=[];let scale=1,total=0;
    if(nodes.length>256)return null;
    const unique=new Set();
    for(const o of nodes){
      if(!o.isMesh)continue;
      if(o.isSkinnedMesh||o.morphTargetInfluences||!o.geometry?.attributes.position)return null;
      const g=o.geometry,p=g.attributes.position;
      if(Object.values(g.attributes).some(a=>a.isInterleavedBufferAttribute||!a.array))return null;
      if(g.index)for(const i of g.index.array)if(!Number.isInteger(i)||i<0||i>=p.count)return null;
      if(!unique.has(g)){unique.add(g);total+=bytes(g);}
      if(total>16*1024*1024)return null; // fixed actor-layout copy admission
      const meshBox=new THREE.Box3();
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(![v.x,v.y,v.z].every(Number.isFinite))return null;box.expandByPoint(v);meshBox.expandByPoint(v);}
      meshBounds.push(meshBox);
      scale=Math.max(scale,o.matrixWorld.getMaxScaleOnAxis());
    }
    if(box.isEmpty())return null;
    if(slots){
      const template=slots[0].nodes;
      if(nodes.length!==template.length)return null;
      for(let i=0;i<nodes.length;i++){
        const a=nodes[i],b=template[i];if(a.isMesh!==b.isMesh)return null;if(!a.isMesh)continue;
        const x=a.geometry,y=b.geometry;
        if(Object.keys(x.attributes).join()!==Object.keys(y.attributes).join())return null;
        for(const k of Object.keys(x.attributes))if(x.attributes[k].array.constructor!==y.attributes[k].array.constructor||x.attributes[k].array.length!==y.attributes[k].array.length)return null;
        if(!!x.index!==!!y.index||x.index?.count!==y.index?.count)return null;
        if(x.index)for(let j=0;j<x.index.count;j++)if(x.index.array[j]!==y.index.array[j])return null;
      }
    }
    return {nodes,box,meshBounds,skin:.03*scale+1e-7,bytes:total};
  }
  // Each complete source mesh sweeps inside its endpoint bounding hull.
  // Query the existing ordered solid/terrain bounds, not global ceilings.
  // Possible contact, missing lineage or budget exhaustion stays UNKNOWN.
  // Complete source-face endpoint spheres enclose corresponding linear sweeps.
  // Reuse the accepted display's exact geometry, not a neutral/reposed actor.
  // Private bounded source-triangle refinement. Corresponding midpoint splits
  // preserve the whole triangle and every linearly interpolated material point.
  const terrainFrames=new Float64Array(18*9);
  function clearTriangle(a,b,skin,budget){
    if(!Number.isFinite(skin)||skin<0)return false;
    for(let k=0;k<3;k++){
      terrainFrames[k*3]=a[k].x;terrainFrames[k*3+1]=a[k].y;terrainFrames[k*3+2]=a[k].z;
      terrainFrames[9+k*3]=b[k].x;terrainFrames[10+k*3]=b[k].y;terrainFrames[11+k*3]=b[k].z;
    }
    const visit=depth=>{
      if(budget.left<1)return false;budget.left--;
      const n=depth*18;
      let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
      for(let k=0;k<6;k++){const i=n+k*3,x=terrainFrames[i],y=terrainFrames[i+1],z=terrainFrames[i+2];
        minX=Math.min(minX,x);minY=Math.min(minY,y);minZ=Math.min(minZ,z);
        maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);maxZ=Math.max(maxZ,z);
      }
      if(!ground.mayReach(minX-skin,maxX+skin,minZ-skin,maxZ+skin,minY-skin))return true;
      if(budget.left<3)return false;budget.left-=3;
      oldCenter.set((terrainFrames[n]+terrainFrames[n+3]+terrainFrames[n+6])/3,
        (terrainFrames[n+1]+terrainFrames[n+4]+terrainFrames[n+7])/3,
        (terrainFrames[n+2]+terrainFrames[n+5]+terrainFrames[n+8])/3);
      newCenter.set((terrainFrames[n+9]+terrainFrames[n+12]+terrainFrames[n+15])/3,
        (terrainFrames[n+10]+terrainFrames[n+13]+terrainFrames[n+16])/3,
        (terrainFrames[n+11]+terrainFrames[n+14]+terrainFrames[n+17])/3);
      let ar=0,br=0;
      for(let k=0;k<3;k++){let i=n+k*3;ar=Math.max(ar,Math.hypot(terrainFrames[i]-oldCenter.x,terrainFrames[i+1]-oldCenter.y,terrainFrames[i+2]-oldCenter.z));
        i+=9;br=Math.max(br,Math.hypot(terrainFrames[i]-newCenter.x,terrainFrames[i+1]-newCenter.y,terrainFrames[i+2]-newCenter.z));}
      ar+=skin;br+=skin;
      const floorOld=ground.floor(oldCenter,ar),floorNew=ground.floor(newCenter,br);
      // The floor cover includes the triangle's bounding disk, so an exact
      // tangency is a conservative tie, not penetration. One millimetre stays
      // well inside the unchanged 15 mm collision / 30 mm display skin.
      const tie=1e-3;
      if(floorOld<=oldCenter.y+tie&&floorNew<=newCenter.y+tie&&
         ground.sweep(oldCenter,ar,newCenter,br))return true;
      if(depth===10)return false;
      let edge=0,longest=-1;
      for(let e=0;e<3;e++){const u=e*3,v=((e+1)%3)*3;let length=0;
        for(const t of [0,9]){let d=0;for(let k=0;k<3;k++)d+=(terrainFrames[n+t+u+k]-terrainFrames[n+t+v+k])**2;length=Math.max(length,d);}
        if(length>longest){longest=length;edge=e;}}
      const u=edge*3,v=((edge+1)%3)*3,next=n+18;
      for(let k=0;k<18;k++)terrainFrames[next+k]=terrainFrames[n+k];
      for(const t of [0,9])for(let k=0;k<3;k++)terrainFrames[next+t+v+k]=(terrainFrames[n+t+u+k]+terrainFrames[n+t+v+k])*.5;
      if(!visit(depth+1))return false;
      for(let k=0;k<18;k++)terrainFrames[next+k]=terrainFrames[n+k];
      for(const t of [0,9])for(let k=0;k<3;k++)terrainFrames[next+t+u+k]=(terrainFrames[n+t+u+k]+terrainFrames[n+t+v+k])*.5;
      return visit(depth+1);
    };
    return visit(0);
  }

  function terrainClearCore(node,prior,offset,skin,budget){
    const g=node.geometry,h=prior.geometry,p=g.attributes.position,q=h.attributes.position;
    const count=g.index?.count??p.count;
    if(count%3)return false;
    for(let j=0;j<count;j+=3){
      for(let k=0;k<3;k++){
        const i=g.index?g.index.getX(j+k):j+k,z=h.index?h.index.getX(j+k):j+k;
        if(i!==z)return false;
        oldVertices[k].fromBufferAttribute(q,z).applyMatrix4(prior.matrixWorld);
        newVertices[k].fromBufferAttribute(p,i).applyMatrix4(node.matrixWorld).add(offset);
      }
      if(!clearTriangle(oldVertices,newVertices,skin,budget))return false;
    }
    return true;
  }
  function terrainClear(...args){
    const s=perf();if(!s)return terrainClearCore(...args);
    const t=performance.now();try{return terrainClearCore(...args);}finally{s.terrain+=performance.now()-t;}
  }
  function certifyCore(offset=new THREE.Vector3()){
    if(!ready||d.headAssetStatus!=='procedural')return false;
    const p=inspect();if(!p)return false;
    if(certifyKey===inspectKey&&certifyDirect===directPose&&
       certifyMeshes===certifiedMeshes&&certifyOffset?.equals(offset))return true;
    const rememberClear=()=>{
      certifyKey=inspectKey;certifyDirect=directPose;certifyMeshes=certifiedMeshes;
      (certifyOffset??=new THREE.Vector3()).copy(offset);
      return true;
    };
    const roots=sources.filter(Boolean);
    if(!world){
      const all=[...roots,...(terrain?[terrain]:[])];
      world=all.map(root=>{root.updateMatrixWorld(true);return {root,box:new THREE.Box3().setFromObject(root,true),stamp:stamp(root)};});
    }
    if(world.some(w=>w.stamp!==stamp(w.root)))return false;
    const clear=f._admitPresentation._clearSourceBounds;
    if(!clear)return false;
    const timedClear=(swept,budget)=>{
      const s=perf();if(!s)return clear(swept,budget);
      const t=performance.now();try{return clear(swept,budget);}finally{s.clear+=performance.now()-t;}
    };
    // The complete posed dragon carries ~79k triangles. The old 65,536 work
    // units could not certify a valid low pass, so the display froze at the
    // first hill; the conservative refinement stays bounded by this budget.
    const budget={left:1<<20};
    let meshIndex=0;
    for(let nodeIndex=0;nodeIndex<p.nodes.length;nodeIndex++){
      const node=p.nodes[nodeIndex];if(!node.isMesh)continue;
      const swept=p.meshBounds[meshIndex].clone().translate(offset);
      if(certifiedMeshes&&!directPose)swept.union(certifiedMeshes[meshIndex]);
      meshIndex++;
      const skin=directPose?p.skin:Math.max(p.skin,certifiedSkin);
      swept.expandByScalar(skin);
      if(!timedClear(swept,budget))return false;
      if(ground?.mayReach(swept.min.x,swept.max.x,swept.min.z,swept.max.z,swept.min.y)){
        const prior=directPose?node:(slots?slots[front].nodes[nodeIndex]:node);
        if(!terrainClear(node,prior,offset,skin,budget))return false;
      }
    }
    return rememberClear();
  }
  function certify(offset=new THREE.Vector3()){
    const s=perf();if(!s)return certifyCore(offset);
    const t=performance.now();try{return certifyCore(offset);}finally{s.certify+=performance.now()-t;}
  }
  function stamp(root){
    root.updateMatrixWorld(true);
    return JSON.stringify(collect(root).map(o=>[o.uuid,o.visible,...o.matrixWorld.elements,
      o.geometry?.uuid,o.geometry?.attributes.position?.version,o.geometry?.index?.version]));
  }
  f._admitPresentation=certify;
  const protect=()=>{
    const s=perf();if(!s)return collision.protectObject(d.group,f);
    const t=performance.now();try{return collision.protectObject(d.group,f);}finally{s.protect+=performance.now()-t;}
  };
  function slot(){
    const group=d.group.clone(true),geos=new Map(),mats=new Map();
    group.traverse(o=>{if(!o.isMesh)return;
      if(!geos.has(o.geometry))geos.set(o.geometry,o.geometry.clone());o.geometry=geos.get(o.geometry);
      const copy=m=>{if(!mats.has(m)){
        const c=m.clone();
        // Material.clone() does not carry onBeforeCompile or the program cache
        // key, so the display clone would render the dragon with stock
        // parameters only: no membrane veins, hide banding or eye shading.
        c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;
        c.needsUpdate=true;mats.set(m,c);
      }return mats.get(m);};
      o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);
    });
    return {group,nodes:collect(group)};
  }
  function commit(){
    if(!certify())return false;
    if(!slots){slots=[slot(),slot()];d._displayLocked=true;}
    const p=inspect(),back=front===0?1:0,target=slots[back];
    // All layout checks precede the copy. The old front stays untouched.
    for(let i=0;i<p.nodes.length;i++){
      const a=p.nodes[i],b=target.nodes[i];
      b.position.copy(a.position);b.quaternion.copy(a.quaternion);b.scale.copy(a.scale);b.visible=a.visible;
      if(!a.isMesh)continue;
      for(const[k,x]of Object.entries(a.geometry.attributes)){b.geometry.attributes[k].array.set(x.array);b.geometry.attributes[k].needsUpdate=true;}
      b.geometry.computeBoundingSphere();if(b.geometry.boundingBox)b.geometry.computeBoundingBox();
    }
    target.group.updateMatrixWorld(true);
    const rejected=collision.lastEnvelope.poseRejected,state=rejected?d._displayState:d.state;
    const position=state.position.clone();
    if(rejected)position.add(target.group.position).sub(d._displayGroup.position);
    if(front>=0)scene.remove(slots[front].group);
    scene.add(target.group);front=back;d._displayGroup=target.group;
    d._displayState={...state,position,quaternion:state.quaternion.clone(),
      landing:rejected?state.landing:!!f.landing};
    certifiedBounds=p.box.clone();
    certifiedMeshes=p.meshBounds.map(b=>b.clone());certifiedSkin=p.skin;
    return true;
  }
  let posed=false,transactions=false;
  // Teleport commit: certify the arrived pose on its own, with no previous-pose
  // sweep. The caller has already resolved collision for this pose.
  function sync(){
    if(!slots)return false;
    directPose=true;inspectKey=null;certifyKey=null;
    try{return commit();}finally{directPose=false;}
  }
  return {
    sync,
    step(dt){
      if(failed)return false;
      inspectKey=null;certifyKey=null;
      const s=perf();const tBegin=performance.now();
      collision.beginStep(f);
      if(s)s.begin+=performance.now()-tBegin;
      try{
        const tUpdate=performance.now();
        dragon.update(dt);
        if(s)s.update+=performance.now()-tUpdate;
        // First bootstrap UNKNOWN never creates either display or history.
        if(!slots&&!certify())return false;
        let response=protect();
        if(!posed&&certify()){
          try{collision.usePosedBodyEnvelope(f);posed=true;}catch{}
          if(posed){protect();response=protect();}
        }
        collision.lastEnvelope=response;
        if(response.recovering||response.blocked||response.solidSweepBlocked||response.narrowphase?.exhausted||response.accepted===false||!certify())return false;
        if(posed&&!transactions){collision.useAcceptedPoseTransaction(f);transactions=true;}
        const tCommit=performance.now();
        const result=commit();
        if(s)s.commit+=performance.now()-tCommit;
        return result;
      }catch(error){
        // Never retry an opaque failed frame or turn its flags green.
        // Known fixed-cohort binding faults are restored inside protectObject;
        // unsupported hierarchy/producer faults retain the old display.
        if(import.meta.env.DEV)window.__displayError={message:error?.message,stack:error?.stack};
        failed=true;collision.lastEnvelope={accepted:false,poseRejected:true,recovering:true};return false;
      }
    }
  };
}
