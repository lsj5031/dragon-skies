import * as THREE from 'three';
import {BANK_TRANSLATION,BANK_CENTER,BANK_RADIUS} from './nativebank-terrain.js';

const WOOD=new Set(['pine_bark','pine_trunk_04','fir_bark','fir_sapling_branches']);
const FOLIAGE=new Set(['pine_twig','fir_twig']);

// Ordinary authored meshes are intentional: the collision factory does not
// expand instance matrices. Its sources are the SAME wood meshes being drawn.
export function createNativeBankTrees({asset,rows,terrain,own,radius=BANK_RADIUS}){
 const root=new THREE.Group();root.name='native_bank_authored_trees';root.position.fromArray(BANK_TRANSLATION);
 const trunks=[],foliage=[],depths=new Map(),seen=new Map(),ray=new THREE.Raycaster();
 const report={sourceActors:0,uniqueTrees:0,duplicates:[],trees:[],woodTriangles:0,foliageTriangles:0,renderTriangles:0,maxGroundingError:0,policy:'exact authored occupied trees; identical geometry/material/world-matrix duplicates collapsed; ordinary rendered wood meshes are the collision sources; no foliage colliders, proxies, reseating, tint or new lights'};
 asset.updateMatrixWorld(true);
 for(const row of rows.filter(r=>['mediumTree','smallTree','largeTree'].includes(r.family))){
  report.sourceActors++;
  const source=asset.getObjectByName(row.object);if(!source)throw Error('Missing authored tree '+row.object);
  const pieces=[];source.traverse(o=>{if(o.isMesh)pieces.push(o);});
  const signature=pieces.map(o=>o.geometry.uuid+':'+o.material.uuid+':'+o.matrixWorld.elements.join(',')).join('|');
  if(seen.has(signature)){report.duplicates.push({source:row.object,sameAs:seen.get(signature)});continue;}seen.set(signature,row.object);
  const position=new THREE.Vector3().setFromMatrixPosition(source.matrixWorld).add(root.position);
  if(Math.abs(position.x-BANK_CENTER[0])>radius||Math.abs(position.z-BANK_CENTER[1])>radius)throw Error('Authored tree base lies outside native core');
  ray.set(new THREE.Vector3(position.x,1000,position.z),new THREE.Vector3(0,-1,0));
  const hit=ray.intersectObject(terrain)[0];if(!hit)throw Error('Native tree has no authored terrain support');
  const gap=position.y-hit.point.y;
  if(Math.abs(gap+.02)>.003)throw Error('Authored tree root no longer matches source two-centimetre burial');
  report.maxGroundingError=Math.max(report.maxGroundingError,Math.abs(gap+.02));
  const tree=source.clone(true);tree.matrixAutoUpdate=false;tree.matrix.copy(source.matrixWorld);root.add(tree);
  let wood=0,leaves=0;
  tree.traverse(o=>{
   if(!o.isMesh)return;
   if(Array.isArray(o.material))throw Error('Authored tree primitives must already be material-separated');
   const m=o.material,n=o.geometry.index.count/3;
   o.castShadow=o.receiveShadow=true;
   if(WOOD.has(m.name)){trunks.push(o);wood+=n;}
   else if(FOLIAGE.has(m.name)){
    // Reuse the existing game canopy coverage/depth policy. Source texture
    // color spaces, maps, UV transforms and PBR values remain untouched.
    m.alphaHash=true;m.transparent=false;m.depthWrite=true;m.alphaTest=0;m.needsUpdate=true;
    if(!depths.has(m)){const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:m.map,alphaMap:m.alphaMap,alphaHash:true,side:m.side});depths.set(m,depth);own(depth);}
    o.customDepthMaterial=depths.get(m);foliage.push(o);leaves+=n;
   }else if(!['pine_dead_branches','fir_dead_branches'].includes(m.name))throw Error('Unclassified authored tree material '+m.name);
   report.renderTriangles+=n;
  });
  if(!wood||!leaves)throw Error('Native tree lacks separated wood/foliage');
  report.trees.push({source:row.object,sourceMatrix:source.matrixWorld.toArray(),gameRoot:position.toArray(),rootTerrainGap:gap,woodTriangles:wood,foliageTriangles:leaves});
  report.woodTriangles+=wood;report.foliageTriangles+=leaves;report.uniqueTrees++;
 }
 return {root,trunks,foliage,depthMaterials:[...depths.values()],report};
}
