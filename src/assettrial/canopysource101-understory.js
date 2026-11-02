import * as THREE from 'three';
import {createCover100} from './canopysource100-cover.js';
import {createMasses98} from './canopysource98-masses.js';
import {triangleSampler97} from './canopysource97-understory.js';

const ROOTS101=[[18.8,580],[28.5,579],[24,584],[5,578],[43,576],[10,557],[34,553],[24,540]];
// One broad, branching ecotone, not repeated rings around individual actors.
export const SPINES101=[
  [[-10,610,2.8],[4,608,3.2],[14,603,3.3],[19,594,2.8],[20,585,2.7],[27,577,2.5]],
  [[19,590,2.5],[27,586,2.8],[33,584,2.6],[35,591,2.5],[36,599,2.8]],
  [[14,603,2.8],[7,594,2.6],[3,584,2.6],[8,575,2.5],[18,573,2.7],[28,575,2.2]]
];
export function clear101(x,z,shrubs=false){
  return Math.hypot(x-38,z-604)<(shrubs?6:4)||ROOTS101.some(([rx,rz])=>Math.hypot(x-rx,z-rz)<(shrubs?2.8:.8));
}
export function understoryPlan101(blocked=()=>false){
  let seed=101937;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),ferns=[];
  const distance=(x,z)=>{
    let best=Infinity;
    for(const spine of SPINES101)for(let i=1;i<spine.length;i++){
      const a=spine[i-1],b=spine[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
      best=Math.min(best,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)/(a[2]+(b[2]-a[2])*t));
    }return best;
  };
  for(let x=-13;x<=40;x+=.8)for(let z=570;z<=614;z+=.8){
    const px=x+(random()-.5)*.45,pz=z+(random()-.5)*.45,d=distance(px,pz);
    // Feathered, irregular outer edge; overlapping core stays continuous.
    if(d>1||d>.75&&random()<.45||clear101(px,pz)||blocked(px,pz))continue;
    const variant=ferns.length%10<8?2+ferns.length%2:ferns.length%2;
    ferns.push({x:px,z:pz,variant,scale:variant<2?1.05+random()*.2:1.25+random()*.3,yaw:random()*Math.PI*2,role:'connected-low-swath',cluster:0});
  }
  const masses=[];
  for(const [x,z,variant] of [[-7,609,3],[1,608,4],[8,604,2],[13,599,4],[16,593,3],[15,585,2],[23,579,4],[31,577,3],[34,585,4],[35,592,3],[36,598,2],[-8,581,1],[1,574,2],[13,573,3],[26,572,2],[34,567,3],[-10,551,0]]){
    if(clear101(x,z,true)||blocked(x,z))continue;
    masses.push({x,z,variant,scale:.85+random()*.18,yaw:random()*Math.PI*2,role:'group-mature',cluster:masses.length});
  }
  return {ferns,masses};
}

export async function createUnderstory101(args){
  const height=triangleSampler97(args.terrain),ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
  args.rocks?.updateWorldMatrix(true,true);
  const blocked=(x,z)=>{
    if(!args.rocks)return false;
    ray.set(new THREE.Vector3(x,1000,z),down);
    return ray.intersectObject(args.rocks,true).some(h=>h.point.y>height(x,z)+.12);
  };
  const plan=understoryPlan101(blocked);
  createCover100({...args,placements101:plan.ferns});const cover=args.state.woodland100;delete args.state.woodland100;
  await createMasses98({...args,composition99:{placements:plan.masses,assemblyName:'woodland101-selective-source-masses',meshPrefix:'woodland101-mass-'}});
  const masses=args.state.woodland99;delete args.state.woodland99;
  for(const key of ['removed99Plants','removed99Triangles','triangleDeltaFrom99'])delete cover[key];
  for(const key of ['removed98Plants','removed98Triangles','triangleDeltaFrom98','rockBounds','clearing'])delete masses[key];
  cover.policy='replace100 collars with connected low fern swathes, original source geometry/PBR/MASK, terrain-normal full-vertex seating';
  masses.policy='selective native A–E source depth at swath shoulders; no juvenile twig fill, protected trunk/rock/dragon openings';
  const addedTriangles=cover.addedTriangles+masses.addedTriangles,alphaTriangles=cover.alphaTriangles+masses.alphaTriangles;
  if(addedTriangles>2037781||alphaTriangles>1350000)throw Error('101 exceeded predeclared99 logical/98 alpha cost budget');
  args.state.woodland101={cover,masses,plants:cover.plants+masses.plants,batches:cover.batches+masses.batches,addedTriangles,alphaTriangles,
    maximumAbsoluteContactGap:Math.max(cover.maximumAbsoluteContactGap,masses.maximumAbsoluteContactGap),
    removed100Plants:180,removed100Triangles:280440,triangleDeltaFrom100:addedTriangles-280440,newSolidObstacles:0,
    policy:'replace collar-only100 assignment with one branching low understory ecotone and selective native source shrub depth; unchanged96 floor/208trees/240baseline ferns/log/gameplay; pass-through',
    costPolicy:'logical triangles <=99 2037781; alpha triangles <=1350000; increased alpha versus100 explicitly buys connected ground coverage, not a GPU speed claim'};
}
