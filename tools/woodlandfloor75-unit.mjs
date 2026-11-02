import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {FLOOR75,floorCoverage75,floorGeometry75,rockContacts75} from '../src/assettrial/canopysource75-floor.js';
test('connected bounded soil/litter field has zero boundary/outside and nonzero links',()=>{
 for(const [x,z] of [[-8,580],[58,580],[24,545],[24,604],[-7,580],[57,580],[24,546],[24,603]])
  assert.deepEqual(floorCoverage75(x,z),{soil:0,litter:0});
 for(const [x,z] of [[5,578],[19,580],[29,579],[43,576],[14,568],[34,553]])assert(floorCoverage75(x,z).soil>.25);
 for(let x=-8;x<59;x+=.5)for(let z=545;z<605;z+=.5){
  const c=floorCoverage75(x,z);assert(c.soil>=0&&c.soil<=.62&&c.litter>=0&&c.litter<=.34);
 }
 assert(floorCoverage75(50,550,[{x:50,z:550}]).soil>floorCoverage75(50,550).soil);
});
test('floor copies original terrain positions/normals exactly with separate native-meter and mask UVs',()=>{
 const geometry=new THREE.PlaneGeometry(100,100,10,10);geometry.rotateX(-Math.PI/2);geometry.translate(24,7,575);
 const before=Array.from(geometry.attributes.position.array),terrain=new THREE.Mesh(geometry),floor=floorGeometry75(terrain,2.1),p=floor.attributes.position;
 const originals=new Set();for(let i=0;i<geometry.index.count;i+=3)
  originals.add(JSON.stringify([0,1,2].flatMap(k=>{const j=geometry.index.getX(i+k);return [geometry.attributes.position.getX(j),geometry.attributes.position.getY(j),geometry.attributes.position.getZ(j)];})));
 for(let i=0;i<p.count;i+=3)assert(originals.has(JSON.stringify([0,1,2].flatMap(k=>[p.getX(i+k),p.getY(i+k),p.getZ(i+k)]))));
 assert.deepEqual(Array.from(geometry.attributes.position.array),before);
 for(let i=0;i<p.count;i++){assert(Math.abs(floor.attributes.uv.getX(i)-p.getX(i)/2.1)<1e-5);assert.equal(p.getY(i),7);}
 assert.equal(FLOOR75.maxX-FLOOR75.minX,64);
});
test('rock contacts follow actual crossing triangles, not an expanded footprint or an airborne rock',()=>{
 const rock=new THREE.Mesh(new THREE.BoxGeometry(4,4,4));rock.position.set(10,0,560);const group=new THREE.Group();group.add(rock);
 const before=Array.from(rock.geometry.attributes.position.array),contacts=rockContacts75(group,()=>0);
 assert(contacts.length>0);assert(contacts.every(p=>Math.abs(p.x-10)<=2.001&&Math.abs(p.z-560)<=2.001));
 assert.deepEqual(Array.from(rock.geometry.attributes.position.array),before);
 rock.position.y=10;assert.equal(rockContacts75(group,()=>0).length,0);
});
