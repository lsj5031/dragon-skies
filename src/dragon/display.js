import * as THREE from 'three';
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js';
import {createTerrainEnvelope} from '../world/collision.js';

/**
 * Whether a resolved collision response may be presented at all. A rejected
 * proposal only withholds the previous displayed pose while the solve left the
 * root unresolved. Once the terrain response has moved the root, the pose that
 * exists is the corrected one: refusing it froze the rendered animal against
 * every hill the flight pushed into while the simulation climbed out unseen.
 * The caller's own terrain/solid certificate still gates the actual commit.
 */
export function admitsPose(response) {
  return !(response.poseRejected || response.narrowphase?.exhausted || response.solidSweepBlocked ||
    (!((response.displacement ?? 0) > 1e-4) && (response.recovering || response.blocked)));
}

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
  let inspectValue=null;
  // One pose identity serves both caches: a serial that advances only when the
  // recorded matrices actually differ. The retired version answered the same
  // yes/no question by joining every matrix element into a string — on the
  // order of 30 KB of string garbage per fixed step, three times a step, to
  // compare 16 floats per node. Comparing the same floats in place allocates
  // nothing and decides identically.
  let poseScratch=new Float64Array(0),poseStored=new Float64Array(0),poseLength=-1,poseSerial=0;
  // The presentation gate and commit ask the same certification question for
  // one fixed-step pose. Reuse a proven-clear answer; the pose is immutable
  // between them, and any new pose or certified history misses this serial.
  let certifySerial=-1,certifyOffset=null,certifyDirect=false,certifyMeshes=null;
  /** Forget the recorded pose: the next inspect() re-derives it unconditionally. */
  function resetPose(){poseLength=-1;certifySerial=-1;}
  function countNodes(o){let n=1;for(const c of o.children)n+=countNodes(c);return n;}
  function writePose(o,out,at){
    const m=o.matrixWorld.elements;
    for(let i=0;i<16;i++)out[at+i]=m[i];
    at+=16;
    for(const c of o.children)at=writePose(c,out,at);
    return at;
  }
  function inspect(){
    d.group.updateMatrixWorld(true);
    const length=countNodes(d.group)*16;
    if(poseScratch.length<length){poseScratch=new Float64Array(length);poseStored=new Float64Array(length);poseLength=-1;}
    writePose(d.group,poseScratch,0);
    if(poseLength===length){
      let same=true;
      for(let i=0;i<length;i++)if(poseScratch[i]!==poseStored[i]){same=false;break;}
      if(same)return inspectValue;
    }
    poseStored.set(poseScratch.subarray(0,length));
    poseLength=length;poseSerial++;
    inspectValue=inspectUncached();
    return inspectValue;
  }
  // Static geometry never rewrites its positions, but this used to re-walk all
  // of it every pose — 27k of the animal's 41k vertices, the skull alone 14.8k.
  // Cache each static position array's convex hull; every world AABB extreme of
  // a mesh is a hull vertex, so transforming the hull yields the same box as
  // walking the mesh, at a fraction of the cost. A geometry only qualifies after
  // its position version is seen unchanged across poses; dynamic parts keep the
  // exact full walk. The one-time local-AABB check below rejects a degenerate
  // hull and leaves the full walk in use.
  const hulls=new WeakMap();
  const hullStats=import.meta.env.DEV?window.__hullStats={builds:0,points:0,checked:0,errors:[],hullUses:0,fullWalks:0}:null;
  function buildHull(g,name){
    const p=g.attributes.position;
    // Small moving parts, notably the 312-vertex mouth, can pause between jaw
    // updates; a hull there is built and thrown away. Their full walk is cheap.
    if(p.count<512)return null;
    const points=new Array(p.count);
    for(let i=0;i<p.count;i++)points[i]=new THREE.Vector3(p.getX(i),p.getY(i),p.getZ(i));
    let hull;
    try{hull=new ConvexGeometry(points);}catch{return null;}
    const a=hull.attributes.position.array,seen=new Set(),out=[];
    for(let i=0;i<a.length;i+=3){
      const key=`${a[i]},${a[i+1]},${a[i+2]}`;
      if(seen.has(key))continue;
      seen.add(key);out.push(a[i],a[i+1],a[i+2]);
    }
    hull.dispose();
    if(out.length>=p.count*3)return null;
    const local=new THREE.Box3(),hullBox=new THREE.Box3(),point=new THREE.Vector3();
    for(const q of points)local.expandByPoint(q);
    for(let i=0;i<out.length;i+=3)hullBox.expandByPoint(point.set(out[i],out[i+1],out[i+2]));
    const exact=local.equals(hullBox);
    if(hullStats){hullStats.checked++;if(!exact)hullStats.errors.push(`${name}:${p.count}->${out.length/3}`);}
    if(!exact)return null;
    if(hullStats){hullStats.builds++;hullStats.points+=out.length/3;}
    return new Float32Array(out);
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
      const cache=hulls.get(g);
      const same=cache&&cache.attr===p&&cache.version===p.version;
      let hull=same?cache.hull:undefined;
      if(same&&hull===undefined)hull=cache.hull=buildHull(g,o.name||'(unnamed)');
      if(hull){
        if(hullStats)hullStats.hullUses++;
        for(let i=0;i<hull.length;i+=3){v.set(hull[i],hull[i+1],hull[i+2]).applyMatrix4(o.matrixWorld);if(![v.x,v.y,v.z].every(Number.isFinite))return null;box.expandByPoint(v);meshBox.expandByPoint(v);}
      }else{
        if(hullStats)hullStats.fullWalks++;
        for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(![v.x,v.y,v.z].every(Number.isFinite))return null;box.expandByPoint(v);meshBox.expandByPoint(v);}
      }
      if(!same){
        if(cache){cache.attr=p;cache.version=p.version;cache.hull=undefined;}
        else hulls.set(g,{attr:p,version:p.version,hull:undefined});
      }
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
    if(certifySerial===poseSerial&&certifyDirect===directPose&&
       certifyMeshes===certifiedMeshes&&certifyOffset?.equals(offset))return true;
    const rememberClear=()=>{
      certifySerial=poseSerial;certifyDirect=directPose;certifyMeshes=certifiedMeshes;
      (certifyOffset??=new THREE.Vector3()).copy(offset);
      return true;
    };
    const roots=sources.filter(Boolean);
    if(!world){
      const all=[...roots,...(terrain?[terrain]:[])];
      // The retired record also built a precise Box3 per world root; nothing
      // ever read it, so boot paid one full vertex scan of the terrain and the
      // landmark batches for a box that was thrown away.
      world=all.map(root=>({root,sig:recordWorld(root)}));
    }
    if(world.some(w=>worldChanged(w.sig,w.root)))return false;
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
  // Every world root is static once boot settles, so "has the world moved
  // since this pose was certified" is a comparison, not a document: the same
  // nodes in the same order, their matrices, visibility, geometry identity and
  // attribute versions, checked in place. The retired version serialised all
  // of that to JSON three times per fixed step and threw the strings away.
  const worldVersion=g=>g?(g.attributes.position?.version??-1)*4096+(g.index?.version??-1):0;
  function recordWorld(root){
    root.updateMatrixWorld(true);
    const nodes=collect(root),data=new Float64Array(nodes.length*18),geoms=new Array(nodes.length);
    for(let i=0;i<nodes.length;i++){
      const o=nodes[i],m=o.matrixWorld.elements,base=i*18;
      for(let k=0;k<16;k++)data[base+k]=m[k];
      data[base+16]=o.visible?1:0;
      data[base+17]=worldVersion(o.geometry);
      geoms[i]=o.geometry??null;
    }
    return {nodes,geoms,data};
  }
  function worldChanged(sig,root){
    // Same forced matrix refresh the retired stamp did, so a root whose
    // transforms were written without a flag is still caught.
    root.updateMatrixWorld(true);
    let i=0;
    const walk=o=>{
      const at=i++;
      if(sig.nodes[at]!==o)return false;
      const m=o.matrixWorld.elements,base=at*18,d=sig.data;
      for(let k=0;k<16;k++)if(d[base+k]!==m[k])return false;
      if(d[base+16]!==(o.visible?1:0))return false;
      if(d[base+17]!==worldVersion(o.geometry))return false;
      if(sig.geoms[at]!==(o.geometry??null))return false;
      for(const c of o.children)if(!walk(c))return false;
      return true;
    };
    return !walk(root)||i!==sig.nodes.length;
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
  // A source attribute's version advances whenever a posed writer marks it
  // dirty (body tube, neck stitch, crest, membranes, arms, oral cavity,
  // cheeks). Static meshes — teeth, claws, eyes — never advance, so after a
  // clone slot has their arrays it can skip the copy. Skip one mesh only when
  // its whole attribute set is unchanged: same source and target geometry,
  // same attribute objects, same versions. A rebuilt attribute or geometry
  // therefore still copies in full.
  const copies=new WeakMap();
  function copyAttributes(a,b){
    const src=a.geometry.attributes,rec=copies.get(b);
    if(rec&&rec.geometry===a.geometry&&rec.target===b.geometry){
      let i=0,same=true;
      for(const k in src){
        const x=src[k],r=rec.attrs[i];
        if(!r||rec.names[i]!==k||r!==x||rec.versions[i]!==x.version){same=false;break;}
        i++;
      }
      if(same&&i===rec.attrs.length)return;
    }
    let entry=rec;
    if(!entry){entry={geometry:a.geometry,target:b.geometry,names:[],attrs:[],versions:[]};copies.set(b,entry);}
    else{entry.geometry=a.geometry;entry.target=b.geometry;}
    let i=0;
    for(const k in src){
      const x=src[k];
      b.geometry.attributes[k].array.set(x.array);b.geometry.attributes[k].needsUpdate=true;
      entry.names[i]=k;entry.attrs[i]=x;entry.versions[i]=x.version;i++;
    }
    entry.names.length=entry.attrs.length=entry.versions.length=i;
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
      copyAttributes(a,b);
      // Copy, do not re-walk: every posed writer refreshes its own geometry's
      // sphere after rewriting vertices (parts.js tubes, membranes and crest,
      // the neck stitch, the oral cavity and the cheeks). Static parts keep
      // the sphere computed here on their first commit. The retired form
      // re-summed every posed vertex of every mesh once per fixed step.
      const sg=a.geometry,bg=b.geometry;
      if(!sg.boundingSphere)sg.computeBoundingSphere();
      if(!bg.boundingSphere)bg.boundingSphere=new THREE.Sphere();
      bg.boundingSphere.copy(sg.boundingSphere);
      if(bg.boundingBox){if(sg.boundingBox)bg.boundingBox.copy(sg.boundingBox);else bg.computeBoundingBox();}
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
    directPose=true;resetPose();
    try{return commit();}finally{directPose=false;}
  }
  return {
    sync,
    /**
     * World-space bounds of the pose actually installed in the scene: the same
     * box the chase camera used to derive a second time by walking every posed
     * vertex again. It belongs to the last successful commit — the pose on
     * screen — not to a pose the presentation gate just refused. Read-only, and
     * null until the first commit.
     */
    posedBounds(){return certifiedBounds;},
    step(dt){
      if(failed)return false;
      resetPose();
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
        if(!admitsPose(response)||!certify())return false;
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
