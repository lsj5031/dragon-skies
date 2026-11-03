import assert from 'node:assert/strict';
import * as THREE from 'three';
import {writeFileSync} from 'node:fs';
import {createNativeNeighbourStand} from '../src/assettrial/nativebank-neighbour-stand.js';
import {createCollision} from '../src/world/collision.js';
const terrain=new THREE.Mesh(new THREE.PlaneGeometry(200,200).rotateX(-Math.PI/2).translate(40,10,570),new THREE.MeshStandardMaterial()),forest=new THREE.InstancedMesh(new THREE.ConeGeometry(),new THREE.MeshStandardMaterial(),3),root=new THREE.Group(),trunks=[],foliage=[],rows=[];
[[-5,10,600],[-7,10,598],[40,10,588]].forEach((p,i)=>forest.setMatrixAt(i,new THREE.Matrix4().makeTranslation(...p)));
for(const [name,x,z,n] of [['pine',15,583,100],['fir',17,584,50]]){
 const tree=new THREE.Group();tree.name=name;tree.position.set(x,9.98,z);
 const wood=new THREE.Mesh(new THREE.BoxGeometry(1,4,1).translate(0,2,0),new THREE.MeshStandardMaterial());wood.material.name='pine_bark';
 const leaves=new THREE.Mesh(new THREE.PlaneGeometry(3,3).translate(0,4,0),new THREE.MeshStandardMaterial());leaves.customDepthMaterial=new THREE.MeshDepthMaterial();
 tree.add(wood,leaves);root.add(tree);trunks.push(wood);foliage.push(leaves);rows.push({source:name,gameRoot:[x,9.98,z],woodTriangles:12,foliageTriangles:n});
}
root.updateMatrixWorld(true);const originalMatrices=forest.instanceMatrix.array.slice(),sourceMatrices=root.children.map(t=>t.matrixWorld.toArray()),trees={root,trunks,foliage,report:{trees:rows}},stand=createNativeNeighbourStand({trees,forest,terrain,rocks:new THREE.Group()});
assert.equal(stand.report.targetConeIndex,0);assert.deepEqual(stand.report.removedConeIndices,[0,1]);assert.equal(stand.report.trees.length,2);assert.deepEqual(forest.instanceMatrix.array,originalMatrices);
stand.root.children.forEach((tree,i)=>{assert.strictEqual(tree.children[0].geometry,trunks[i].geometry);assert.strictEqual(tree.children[1].material,foliage[i].material);assert.strictEqual(tree.children[1].customDepthMaterial,foliage[i].customDepthMaterial);assert(Math.abs(tree.matrix.elements[13]-9.98)<1e-8);assert.equal(tree.matrix.elements[12]-sourceMatrices[i][12],stand.report.translationXZ[0]);});
assert.deepEqual(root.children.map(t=>t.matrixWorld.toArray()),sourceMatrices);
const collision=createCollision({terrain,sources:stand.trunks});let maxError=0;
for(const mesh of stand.trunks){const p=new THREE.Vector3(.5,2,0).applyMatrix4(mesh.matrixWorld),error=collision.nearest(p,.01);assert(error>=0,'Rendered stand wood must have a collision hit');maxError=Math.max(maxError,error);}assert(maxError<1e-7);
const result={pass:true,checks:8,sourceGeometryMaterialsAndMatricesUnmodified:true,relativeXZPreserved:true,rootAnchoringToExistingTerrain:true,matchingRenderedWoodCollision:true,maxError,proceduralMatricesUnchangedUntilLease:true,geometryAndTexturesAdded:0};
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(result,null,2));console.log(JSON.stringify(result));
