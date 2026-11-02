import * as THREE from 'three';
import {createMasses98} from './canopysource98-masses.js';

export const CLEARING99={x:25,z:595,rx:11,rz:15};
export function inClearing99(x,z){return ((x-CLEARING99.x)/CLEARING99.rx)**2+((z-CLEARING99.z)/CLEARING99.rz)**2<1;}

export function groupPlacements99(rockBounds=[]){
  let seed=99171;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const placements=[],centers=[
    [-8,606],[4,617],[15,609],[-10,590],[2,581],[32,565],[38,573],[13,554],[-8,552],[34,550],[57,618],
    [-145,420],[-105,450],[-57,410],[-7,432],[62,408],[-150,514],[-114,574],[-65,541],[-28,493],[78,472],[-142,627],[-73,629]
  ];
  const roots=[[18.8,580],[28.5,579],[24,584]];
  function add(x,z,variant,scale,role,cluster){
    if(inClearing99(x,z)||roots.some(([rx,rz])=>Math.hypot(x-rx,z-rz)<1.15))return;
    if(rockBounds.some(b=>x>b.minX-.25&&x<b.maxX+.25&&z>b.minZ-.25&&z<b.maxZ+.25))return;
    placements.push({x,z,variant,scale,yaw:random()*Math.PI*2,role,cluster});
  }
  centers.forEach(([cx,cz],cluster)=>{
    const near=cluster<11,count=near?2:3;
    for(let i=0;i<count;i++){
      const angle=random()*Math.PI*2,r=.3+random()*1.25;
      const variant=near?2+Math.floor(random()*3):Math.floor(random()*5);
      add(cx+Math.cos(angle)*r,cz+Math.sin(angle)*r,variant,.78+random()*.28,'group-mature',cluster);
    }
    for(let i=0;i<2+(cluster%3);i++){
      const angle=random()*Math.PI*2,r=1.4+random()*1.2;
      add(cx+Math.cos(angle)*r,cz+Math.sin(angle)*r,5+(i%2),.8+random()*.35,'group-low-edge',cluster);
    }
  });
  roots.forEach(([x,z],root)=>[[-1.5,.7],[.8,1.8],[1.3,-1.3]].forEach(([dx,dz],i)=>
    add(x+dx,z+dz,5+(i%2),.8+random()*.2,'root-low-transition',23+root)));
  rockBounds.forEach((b,rock)=>{
    // Outside the real world AABB: low fringes, not mature shrubs hiding the scan.
    for(let i=0;i<4;i++){
      const t=.15+i*.22;
      add(b.minX-.65,b.minZ+(b.maxZ-b.minZ)*t,5+(i%2),.85+random()*.25,'rock-low-transition',26+rock);
      add(b.minX+(b.maxX-b.minX)*t,b.maxZ+.65,5+((i+1)%2),.85+random()*.25,'rock-low-transition',26+rock);
    }
  });
  return placements;
}

export async function createGroups99(args){
  const rockBounds=[];args.rocks?.updateWorldMatrix(true,true);
  for(const rock of args.rocks?.children??[]){
    const b=new THREE.Box3().setFromObject(rock),c=b.getCenter(new THREE.Vector3());
    if(b.isEmpty()||Math.hypot(c.x-24,c.z-584)>70)continue;
    rockBounds.push({minX:b.min.x,maxX:b.max.x,minZ:b.min.z,maxZ:b.max.z});
  }
  return createMasses98({...args,composition99:{placements:groupPlacements99(rockBounds),rockBounds,clearing:CLEARING99}});
}
