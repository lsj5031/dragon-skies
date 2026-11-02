import * as THREE from 'three';
import {createCollision} from '../world/collision.js';
import {createContacts103} from './canopysource103-contact.js';
import {triangleSampler97} from './canopysource97-understory.js';
import {PATCH74} from './canopysource74-patch.js';

export const ROCK_PLAN107=[
  [61,593,12,.4,3],[69,588,9,2.2,2],[54,587,7,-.8,0],
  [12,566,10,.6,5],[20,563,8,2.1,6],[5,561,6,-.9,1],[12,556,5,1.3,4],
];
export function seatRock107(mesh,[x,z,width,yaw,variant],height){
  const box=mesh.geometry.boundingBox??(mesh.geometry.computeBoundingBox(),mesh.geometry.boundingBox),size=box.getSize(new THREE.Vector3()),scale=width/Math.max(size.x,size.z);
  const matrix=new THREE.Matrix4().compose(new THREE.Vector3(x,0,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw),new THREE.Vector3().setScalar(scale));
  matrix.fromArray(new Float32Array(matrix.elements));
  const p=mesh.geometry.attributes.position,v=new THREE.Vector3(),cut=box.min.y+size.y*.12;let y=Infinity,baseVertices=0;
  for(let i=0;i<p.count;i++)if(p.getY(i)<=cut){v.fromBufferAttribute(p,i).applyMatrix4(matrix);y=Math.min(y,height(v.x,v.z)-v.y-.12);baseVertices++;}
  matrix.elements[13]=Math.fround(y);
  let minimum=Infinity,maximum=-Infinity,baseMaximum=-Infinity;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(matrix);const gap=v.y-height(v.x,v.z);minimum=Math.min(minimum,gap);maximum=Math.max(maximum,gap);if(p.getY(i)<=cut)baseMaximum=Math.max(baseMaximum,gap);}
  if(!baseVertices||!Number.isFinite(y)||baseMaximum>-.119||maximum<.5)throw Error('107 native base band not buried or rock fully buried');
  mesh.matrixAutoUpdate=false;mesh.matrix.copy(matrix);
  return {x,z,width,yaw,variant,scale,y:matrix.elements[13],minimum,maximum,baseMaximum,baseVertices};
}

export function collisionOwner107({world,retired,formation,state}){
  const {collision:c,map,marks,rocks}=world;let saved,index,baseline,prepared,disposed=false;
  const originals=retired.map(root=>({root,visible:root.visible}));
  const owner={state,
    prepare(trunk=null){
      if(index||disposed)throw Error('107 collision owner already prepared or disposed');
      const terrain=map.terrain.clone(false);terrain.userData={};terrain.matrixWorld.copy(map.terrain.matrixWorld);
      const common=[marks.group,rocks.mesh],outside=map.coast.group.children.filter(o=>!retired.includes(o));
      baseline=createCollision({terrain,sources:[...common,map.coast.group]});
      if(baseline.triCount!==c.triCount||baseline.componentCount!==c.componentCount)throw Error('107 refuses an unrepresented existing collision owner');
      prepared=Object.getOwnPropertyDescriptors(c);
      formation.updateWorldMatrix(true,true);
      index=createCollision({terrain,sources:[...common,...outside,formation,...(trunk?[trunk]:[])]});
      const v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),d=new THREE.Vector3();
      let fitSamples=0,maximumFitError=0;
      const centres=(root,step,visit)=>root.traverse(mesh=>{
        if(!mesh.isMesh)return;const p=mesh.geometry.attributes.position,ix=mesh.geometry.index;
        for(let i=0;i<ix.count;i+=3*step){
          a.fromBufferAttribute(p,ix.getX(i)).applyMatrix4(mesh.matrixWorld);b.fromBufferAttribute(p,ix.getX(i+1)).applyMatrix4(mesh.matrixWorld);d.fromBufferAttribute(p,ix.getX(i+2)).applyMatrix4(mesh.matrixWorld);
          v.copy(a).add(b).add(d).multiplyScalar(1/3);visit(v);
        }
      });
      centres(formation,347,p=>{const error=index.nearest(p,.001);if(error<0)throw Error('107 visible surface has no matching collider');maximumFitError=Math.max(maximumFitError,error);fitSamples++;});
      const removedPerRoot=retired.map(root=>{let removed=0;centres(root,701,p=>{if(baseline.nearest(p,.001)>=0&&index.nearest(p,.25)<0)removed++;});return removed;});
      if(maximumFitError>1e-7||removedPerRoot.some(n=>n<10))throw Error('107 collider fit or retired slab removal proof failed');
      Object.assign(state,{collisionBefore:baseline.triCount,collisionAfter:index.triCount,collisionTriangleDelta:index.triCount-baseline.triCount,fitSamples,maximumFitError,removedOldSurfaceProbesPerRoot:removedPerRoot,active:false});
    },
    show(on){
      if(disposed)return;
      if(on&&!state.active){
        if(!index||!Object.entries(prepared).every(([key,d])=>{const current=Object.getOwnPropertyDescriptor(c,key);return current?.value===d.value&&current?.get===d.get;}))throw Error('107 collision owner ordering changed');
        saved=Object.getOwnPropertyDescriptors(c);Object.defineProperties(c,Object.getOwnPropertyDescriptors(index));
        for(const r of originals)r.root.visible=false;formation.visible=true;state.active=true;
      }else if(!on&&state.active){
        formation.visible=false;for(const r of originals)r.root.visible=r.visible;
        Object.defineProperties(c,saved);saved=null;state.active=false;
      }
    },
    dispose(){if(disposed)return;owner.show(false);disposed=true;}
  };
  return owner;
}

export async function createRocks107(args){
  await createContacts103(args);
  const small=args.group.getObjectByName('woodland103-pine-forest-contact'),formation=new THREE.Group();formation.name='woodland107-authored-formations';formation.visible=false;args.group.add(formation);
  const height=triangleSampler97(args.terrain),placements=[];
  for(const plan of ROCK_PLAN107){
    const source=small.children.find(o=>o.name.startsWith('woodland103-rock-'+plan[4]+'-'));
    const mesh=new THREE.Mesh(source.geometry,source.material);mesh.name='woodland107-native-'+plan[4];mesh.customDepthMaterial=source.customDepthMaterial;mesh.castShadow=mesh.receiveShadow=true;
    placements.push({...seatRock107(mesh,plan,height),triangles:mesh.geometry.index.count/3});formation.add(mesh);
  }
  const retired=args.rocks.children.filter(o=>o.position.x>=PATCH74.minX&&o.position.x<=PATCH74.maxX&&o.position.z>=PATCH74.minZ&&o.position.z<=PATCH74.maxZ);
  if(retired.length!==2)throw Error('107 requires exactly two old slab roots');
  const base=args.state.woodland103,addedTriangles=placements.reduce((n,p)=>n+p.triangles,0),retiredTriangles=retired.reduce((n,root)=>{root.traverse(o=>{if(o.isMesh)n+=o.geometry.index.count/3;});return n;},0);
  const replacement={placements,meshes:7,retiredRoots:2,addedTriangles,retiredTriangles,visibleTriangleDelta:addedTriangles-retiredTriangles,extraGeometryBytes:0,extraTextures:0,policy:'replace two slab render roots AND exact collider triangles with seven intact native PineForest forms; all103plant/log/hero/small-rock placements retained'};
  delete args.state.woodland103;args.state.triangles+=addedTriangles;
  args.state.woodland107={...base,replacement,addedTriangles:base.addedTriangles+addedTriangles,batches:base.batches+7,triangleDeltaFrom105:addedTriangles,wholeSceneTriangleDeltaFrom105:addedTriangles-retiredTriangles,newSolidObstacles:7,policy:replacement.policy};
  delete args.state.woodland107.triangleDeltaFrom102;
  return collisionOwner107({world:args.world,retired,formation,state:replacement});
}
