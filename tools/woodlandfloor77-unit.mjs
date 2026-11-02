import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {FLOOR77,coverage77,geometry77,links77} from '../src/assettrial/canopysource77-floor.js';
const anchors=[{x:19,z:580,radius:2.5,root:true},{x:29,z:579,radius:2.4,root:true},{x:33,z:566,radius:1.1,root:false}],links=links77(anchors);
test('bounded field vanishes at every perimeter and outside, finite within',()=>{
  for(const x of [-26,-25,73,74])for(const z of [531,532,570,622,623])assert.deepEqual(coverage77(x,z,anchors,links),[0,0,0,0]);
  for(let x=-24;x<73;x+=2)for(let z=533;z<622;z+=2)assert(coverage77(x,z,anchors,links).every(v=>Number.isFinite(v)&&v>=0&&v<=1));
});
test('noncontact interiors remain continuous and irregular, contacts and bridges are faint additions',()=>{
  const samples=[];
  for(let x=0;x<45;x+=1.3)for(let z=548;z<605;z+=1.7){const a=coverage77(x,z,anchors,links);samples.push(a[2]);assert(a[0]>.4);assert(a[2]>=.12&&a[2]<.43);}
  assert(Math.max(...samples)-Math.min(...samples)>.1);
  assert.equal(links.length,1);
  const withLink=coverage77(24,579.5,anchors,links),without=coverage77(24,579.5,anchors,[]);
  assert(withLink[2]>without[2]);assert(withLink[2]-without[2]<.046);
  assert.notEqual(coverage77(19,580,anchors,links)[1],coverage77(19.2,580.3,anchors,links)[1]);
});
test('rotated physical UV scale and source positions/normals remain exact',()=>{
  const terrain={geometry:new THREE.PlaneGeometry(100,100,10,10)};terrain.geometry.rotateX(-Math.PI/2);terrain.geometry.translate(24,0,577);
  const source=terrain.geometry.attributes.position,vertices=new Set();
  for(let i=0;i<source.count;i++)vertices.add(JSON.stringify([source.getX(i),source.getY(i),source.getZ(i)]));
  for(const tile of [1,1.4,2.1]){
    const g=geometry77(terrain,tile,1.43),p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<p.count;i+=3){assert(vertices.has(JSON.stringify([p.getX(i),p.getY(i),p.getZ(i)])));assert(Math.abs(Math.hypot(uv.getX(i+1)-uv.getX(i),uv.getY(i+1)-uv.getY(i))*tile-Math.hypot(p.getX(i+1)-p.getX(i),p.getZ(i+1)-p.getZ(i)))<1e-4);}
    g.dispose();
  }
  terrain.geometry.dispose();
});
