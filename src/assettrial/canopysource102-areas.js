import * as THREE from 'three';
import {createCover100} from './canopysource100-cover.js';
import {createMasses98} from './canopysource98-masses.js';
import {triangleSampler97} from './canopysource97-understory.js';

const ROOTS102=[[18.8,580],[28.5,579],[24,584],[5,578],[43,576],[10,557],[34,553],[24,540]];
export const AREAS102=[[-1,610,8,6,.35],[10,602,7,7,-.3],[18,589,8,9,.2],[31,591,6,9,-.2],[13,577,9,6,.5],[1,585,8,8,.1],[27,611,6,4,-.5]];
export function clear102(x,z,shrubs=false){
  if(Math.hypot(x-38,z-604)<(shrubs?6:4)||ROOTS102.some(([rx,rz])=>Math.hypot(x-rx,z-rz)<(shrubs?3.2:.8)))return true;
  return ((x-21)/3.8)**2+((z-600)/5.2)**2<1||Math.hypot(x-5,z-596)<2;
}
export function areaField102(x,z){
  let best=-Infinity,area=-1;
  AREAS102.forEach(([cx,cz,rx,rz,yaw],i)=>{
    const dx=x-cx,dz=z-cz,u=(dx*Math.cos(yaw)+dz*Math.sin(yaw))/rx,v=(-dx*Math.sin(yaw)+dz*Math.cos(yaw))/rz,a=Math.atan2(v,u);
    const edge=1+.13*Math.sin(a*3+i*1.73)+.08*Math.cos(a*5-i*.91),score=1-Math.hypot(u,v)/edge;
    if(score>best){best=score;area=i;}
  });return {score:best,area};
}
export function areaPlan102(blocked=()=>false){
  let seed=102031;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),ferns=[],buckets=new Map();
  for(let attempt=0;attempt<18000&&ferns.length<720;attempt++){
    const index=Math.floor(random()*AREAS102.length),[cx,cz,rx,rz,yaw]=AREAS102[index],a=random()*Math.PI*2,r=random()**.68;
    const u=Math.cos(a)*rx*r,v=Math.sin(a)*rz*r,x=cx+u*Math.cos(yaw)-v*Math.sin(yaw),z=cz+u*Math.sin(yaw)+v*Math.cos(yaw),field=areaField102(x,z);
    if(field.score<0||clear102(x,z)||random()>.25+.75*Math.min(1,field.score*1.8))continue;
    const spacing=.44+.48*Math.max(0,1-field.score),gx=Math.floor(x),gz=Math.floor(z);let overlaps=false;
    for(let ix=gx-2;ix<=gx+2&&!overlaps;ix++)for(let iz=gz-2;iz<=gz+2&&!overlaps;iz++)
      overlaps=(buckets.get(ix+','+iz)??[]).some(p=>Math.hypot(x-p.x,z-p.z)<(spacing+p.spacing)/2);
    if(overlaps||blocked(x,z))continue;
    const variant=(random()<.18?0:2)+Math.floor(random()*2),scale=variant<2?.95+random()*.25:1.15+random()*.35;
    const p={x,z,variant,scale,yaw:random()*Math.PI*2,spacing,role:'irregular-area-mass',cluster:field.area};ferns.push(p);
    const key=gx+','+gz;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(p);
  }
  const masses=[];
  for(const [x,z,variant] of [[-4,611,0],[2,606,4],[9,601,1],[14,594,3],[17,586,4],[31,589,4],[35,598,3],[25,576,2],[-.5,579,4],[-5,583,1],[-10,552,0],[15,572,3],[-10,575,2]]){
    if(clear102(x,z,true)||blocked(x,z))continue;
    masses.push({x,z,variant,scale:.88+random()*.16,yaw:random()*Math.PI*2,role:'group-mature',cluster:masses.length});
  }
  return {ferns,masses};
}

export async function createAreas102(args){
  const height=triangleSampler97(args.terrain),ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
  args.rocks?.updateWorldMatrix(true,true);
  const blocked=(x,z)=>{
    if(!args.rocks)return false;ray.set(new THREE.Vector3(x,1000,z),down);
    return ray.intersectObject(args.rocks,true).some(h=>h.point.y>height(x,z)+.12);
  };
  const plan=areaPlan102(blocked);
  createCover100({...args,placements101:plan.ferns,assemblyName:'woodland102-area-low-cover',meshPrefix:'woodland102-cover-'});
  const cover=args.state.woodland100;delete args.state.woodland100;
  await createMasses98({...args,composition99:{placements:plan.masses,assemblyName:'woodland102-selective-source-masses',meshPrefix:'woodland102-mass-'}});
  const masses=args.state.woodland99;delete args.state.woodland99;
  for(const key of ['removed99Plants','removed99Triangles','triangleDeltaFrom99'])delete cover[key];
  for(const key of ['removed98Plants','removed98Triangles','triangleDeltaFrom98','rockBounds','clearing'])delete masses[key];
  cover.policy='replace101 spine/grid with irregular area-based minimum-distance native fern masses, dense cores/feathered edges/readable openings; original rigid terrain support/MASK';
  masses.policy='native A–E height hierarchy at irregular mass shoulders, original source PBR/alphaHash; trunk/rock/dragon clear';
  masses.nativeScale='uniform .88–1.04 around authored geometry';
  const addedTriangles=cover.addedTriangles+masses.addedTriangles,alphaTriangles=cover.alphaTriangles+masses.alphaTriangles;
  if(addedTriangles>1334252||alphaTriangles>1009452||plan.ferns.length>720)throw Error('102 exceeded101 logical/alpha or predeclared fern count budget');
  args.state.woodland102={cover,masses,plants:cover.plants+masses.plants,batches:cover.batches+masses.batches,addedTriangles,alphaTriangles,
    maximumAbsoluteContactGap:Math.max(cover.maximumAbsoluteContactGap,masses.maximumAbsoluteContactGap),
    removed101Ferns:842,removed101Shrubs:14,removed101Triangles:1334252,triangleDeltaFrom101:addedTriangles-1334252,newSolidObstacles:0,
    policy:'remove regular101 ribbon placement; one irregular area ecological mass composition; unchanged96floor/208trees/240baselineferns/log/gameplay; pass-through',
    costPolicy:'<=101 1334252logical/1009452alpha; <=720candidateferns, no grid or spines; source area/triangle count are not projected overdraw or nativeGPU performance'};
}
