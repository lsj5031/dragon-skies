import assert from 'node:assert/strict';
import * as THREE from 'three';
import {joinBankTerrain,subtractBankGeometry} from '../src/assettrial/nativebank-terrain.js';
const original=new THREE.PlaneGeometry(80,80,20,20).rotateX(-Math.PI/2).translate(23,10,588),nativeGeometry=new THREE.PlaneGeometry(50,50,37,37).rotateX(-Math.PI/2).translate(23,9,588);
const p=nativeGeometry.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,9+.3*Math.sin(p.getX(i)*.8)+.2*Math.cos(p.getZ(i)*.7));
original.setAttribute('color',new THREE.Float32BufferAttribute(Array.from({length:original.attributes.position.count},()=>[.2,.4,.1]).flat(),3));
nativeGeometry.computeVertexNormals();const native=new THREE.Mesh(nativeGeometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),before=original.attributes.position.array.slice(),result=joinBankTerrain(original,native);
assert.deepEqual(original.attributes.position.array,before);const g=result.geometry,positions=g.attributes.position,edges=new Map();let area=0;
const key=i=>[positions.getX(i),positions.getY(i),positions.getZ(i)].map(x=>x.toFixed(4)).join(',');
for(let i=0;i<g.index.count;i+=3){const ids=[0,1,2].map(k=>g.index.getX(i+k)),a=ids.map(j=>[positions.getX(j),positions.getZ(j)]);area+=Math.abs((a[1][0]-a[0][0])*(a[2][1]-a[0][1])-(a[1][1]-a[0][1])*(a[2][0]-a[0][0]))/2;
 for(let k=0;k<3;k++){const v=[key(ids[k]),key(ids[(k+1)%3])].sort().join('|');edges.set(v,(edges.get(v)??0)+1);}}
assert(Math.abs(area-6400)<.005,area);const cracks=[...edges].filter(([key,n])=>n===1&&key.split('|').every(p=>{const [x,,z]=p.split(',').map(Number);return x>-16.9&&x<62.9&&z>548.1&&z<627.9;}));assert.equal(cracks.length,0,JSON.stringify(cracks.slice(0,4)));
assert(result.report.nativeCoreTriangles>0&&result.report.seamTriangles>0);assert.equal(g.groups.length,3);
const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),ray=new THREE.Raycaster(),height=(m,x,z)=>{ray.set(new THREE.Vector3(x,100,z),new THREE.Vector3(0,-1,0));return ray.intersectObject(m)[0].point.y;};
for(const [x,z] of [[23,588],[19,584],[27,592]])assert(Math.abs(height(mesh,x,z)-height(native,x,z))<1e-4);
assert.equal(height(mesh,0,560),10);const ring=g.groups[2];for(let i=ring.start;i<ring.start+ring.count;i++)assert(Math.abs(g.attributes.color.getX(g.index.getX(i))-.2)<1e-6);
const rock=new THREE.Mesh(new THREE.BoxGeometry(80,10,80),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));rock.position.set(23,10,588);rock.updateMatrixWorld(true);
const originalRock=rock.geometry.attributes.position.array.slice(),exterior=subtractBankGeometry(rock),replacement=new THREE.Mesh(exterior,rock.material);replacement.position.copy(rock.position);replacement.updateMatrixWorld(true);
assert.deepEqual(rock.geometry.attributes.position.array,originalRock);let retainedArea=0;
for(let i=0;i<exterior.index.count;i+=3){const v=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(exterior.attributes.position,exterior.index.getX(i+k)));const centre=v[0].clone().add(v[1]).add(v[2]).multiplyScalar(1/3).add(rock.position);assert(Math.abs(centre.x-23)>=12-1e-5||Math.abs(centre.z-588)>=12-1e-5);retainedArea+=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).length()/2;}
assert(Math.abs(retainedArea-14848)<.001,retainedArea);
for(const [x,z] of [[0,560],[40,588],[23,610],[10,588]])assert(Math.abs(height(replacement,x,z)-height(rock,x,z))<1e-5);
ray.set(new THREE.Vector3(23,100,588),new THREE.Vector3(0,-1,0));assert.equal(ray.intersectObject(replacement).length,0);
const grove=joinBankTerrain(original,native,18),groveMesh=new THREE.Mesh(grove.geometry,mesh.material),gp=grove.geometry.attributes.position,gi=grove.geometry.index,groveEdges=new Map();let groveArea=0;
for(let i=0;i<gi.count;i+=3){const ids=[0,1,2].map(k=>gi.getX(i+k)),v=ids.map(id=>new THREE.Vector3().fromBufferAttribute(gp,id));groveArea+=Math.abs((v[1].x-v[0].x)*(v[2].z-v[0].z)-(v[1].z-v[0].z)*(v[2].x-v[0].x))/2;for(let k=0;k<3;k++){const edge=[v[k],v[(k+1)%3]].map(p=>p.toArray().map(x=>x.toFixed(4)).join(',')).sort().join('|');groveEdges.set(edge,(groveEdges.get(edge)??0)+1);}}
const groveCracks=[...groveEdges].filter(([edge,n])=>n===1&&edge.split('|').every(p=>{const [x,,z]=p.split(',').map(Number);return x>-16.9&&x<62.9&&z>548.1&&z<627.9;}));assert(Math.abs(groveArea-6400)<.005);assert.equal(groveCracks.length,0,JSON.stringify(groveCracks));for(const [x,z] of [[6,571],[23,588],[40,605]])assert(Math.abs(height(groveMesh,x,z)-height(native,x,z))<1e-4);
const groveExterior=subtractBankGeometry(rock,22),groveReplacement=new THREE.Mesh(groveExterior,rock.material);groveReplacement.position.copy(rock.position);groveReplacement.updateMatrixWorld(true);for(const [x,z] of [[0,560],[47,588],[23,612]])assert(Math.abs(height(groveReplacement,x,z)-height(rock,x,z))<1e-5);ray.set(new THREE.Vector3(23,100,588),new THREE.Vector3(0,-1,0));assert.equal(ray.intersectObject(groveReplacement).length,0);
console.log(JSON.stringify({pass:true,checks:14,existingChecks:12,groveChecks:2,area,groveArea,cracks:cracks.length,retainedRockArea:retainedArea,terrain:result.report,groveTerrain:grove.report,exterior:exterior.userData.bankSubtraction}));
