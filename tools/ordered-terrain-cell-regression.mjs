import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import * as T from 'three';

const repo=fileURLToPath(new URL('../',import.meta.url));
const source=readFileSync(new URL('../src/world/collision.js',import.meta.url),'utf8');
const before=execFileSync('git',['-C',repo,'show','f73260111725378a821ab88b675c683d084ca9b3:src/world/collision.js'],{encoding:'utf8'});
globalThis.__terrainRangeScans={};
async function load(text,key){
 globalThis.__terrainRangeScans[key]={floor:0,sweep:0};
 for(const name of ['floor','sweep']){
  const start=text.indexOf('  const '+name+' ='),end=text.indexOf(name==='floor'?'  // Continuous sphere/triangle contact':'  const envelope =',start);
  let part=text.slice(start,end);
  const loop=part.includes('const t = bucket[i];')?'const t = bucket[i];':'for (const t of grid.get(key(x,z)) ?? []) {';
  assert(part.includes(loop),'retained actual triangle loop');
  part=part.replace(loop,loop+`globalThis.__terrainRangeScans[${JSON.stringify(key)}].${name}++;`);
  const exact=name==='floor'?'const sx = t[9], sz = t[10]':'const norm=Math.hypot(t[9],1,t[10])';
  assert(part.includes(exact),'retained exact primitive marker');
  part=part.replace(exact,'globalThis.__terrainRangeTrace.push(t.slice(0,9));'+exact);
  text=text.slice(0,start)+part+text.slice(end);
 }
 text=text.replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replace("from './triangle-contact.js'",`from ${JSON.stringify(new URL('../src/world/triangle-contact.js',import.meta.url).href)}`);
 return import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'));
}
const baseline=await load(before,'flat'),current=await load(source,'ordered');
let queries=0;
function compare(a,b,name,...args){
 globalThis.__terrainRangeTrace=[];
 const expected=a[name](...args),trace=globalThis.__terrainRangeTrace;
 globalThis.__terrainRangeTrace=[];
 const actual=b[name](...args);
 assert.equal(actual,expected,name+' exact output');
 assert.deepEqual(globalThis.__terrainRangeTrace,trace,name+' original exact-predicate order');
 queries++;
 return actual;
}
function triangle(points){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
 return new T.Mesh(g);
}
function pair(mesh,cell=12){
 return [baseline.createTerrainEnvelope(mesh,cell),current.createTerrainEnvelope(mesh,cell)];
}
let seed=1049;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
for(const indexed of [true,false]){
 const geometry=new T.PlaneGeometry(24,24,80,80);
 geometry.rotateX(-Math.PI/2);
 const p=geometry.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,.7*Math.sin(p.getX(i)*.9)+.4*Math.cos(p.getZ(i)*1.3));
 const mesh=new T.Mesh(indexed?geometry:geometry.toNonIndexed());
 const parent=new T.Group();parent.position.set(-3,2,5);parent.rotation.set(.08,.31,-.04);parent.scale.set(1.1,.8,.9);parent.add(mesh);
 const [a,b]=pair(mesh);
 for(let pass=0;pass<2;pass++)for(let i=0;i<96;i++){
  const point=new T.Vector3(random()*32-19,random()*7-1,random()*32-11);
  if(i%4===0)point.x=Math.round(point.x/12)*12+(i%8?1e-10:0);
  const radius=[0,.03,.2,1,3,6][i%6],end=point.clone().add(new T.Vector3(random()*5-2.5,random()*4-2,random()*5-2.5));
  const endRadius=[.01,.8,.1,2,.03,4][i%6];
  compare(a,b,'floor',point,radius);
  compare(a,b,'near',point,radius);
  compare(a,b,'mayReach',point.x-radius,point.x+radius,point.z-radius,point.z+radius,point.y-radius);
  compare(a,b,'sweep',point,radius,end,endRadius);
 }
 // New generations and parent transforms cannot mutate a retained envelope.
 const oldPoint=new T.Vector3(-3,1,5);
 compare(a,b,'floor',oldPoint,.4);
 const position=mesh.geometry.attributes.position;
 for(let i=0;i<position.count;i++)position.setY(i,position.getY(i)+.6);
 position.needsUpdate=true;parent.position.y+=.3;
 const [nextA,nextB]=pair(mesh);
 assert.notEqual(nextB,b);
 compare(a,b,'floor',oldPoint,.4);
 compare(nextA,nextB,'floor',oldPoint,.4);
 if(mesh.geometry.index){
  const ix=mesh.geometry.index;[ix.array[0],ix.array[3]]=[ix.array[3],ix.array[0]];ix.needsUpdate=true;
  const [indexA,indexB]=pair(mesh);compare(indexA,indexB,'sweep',oldPoint,.1,oldPoint.clone().setY(4),1);
 }
 // Shared geometry, independent owners and alternating cached transforms.
 const sibling=new T.Mesh(mesh.geometry);sibling.position.set(2,-1,-3);
 const [sibA,sibB]=pair(sibling);
 compare(sibA,sibB,'floor',new T.Vector3(2,-2,-3),1);
 compare(nextA,nextB,'floor',oldPoint,.4);
 const [againA,againB]=pair(mesh);compare(againA,againB,'floor',oldPoint,.4);
}
// Dynamic radius, stationary embedded faces and an obstacle between clear ends.
const flat=triangle([[-10,0,-10],[10,0,-10],[0,0,10]]);
const [fa,fb]=pair(flat),center=new T.Vector3(0,1.5,0);
assert.equal(compare(fa,fb,'sweep',center,.1,center,2),false);
assert.equal(compare(fa,fb,'sweep',center,2,center,.1),false);
assert.equal(compare(fa,fb,'sweep',new T.Vector3(0,.1,0),.2,new T.Vector3(0,.1,0),.2),false);
const ridge=triangle([[-.1,4,-10],[.1,4,-10],[0,4,10]]);
const [ra,rb]=pair(ridge),left=new T.Vector3(-2,4,0),right=new T.Vector3(2,4,0);
assert.equal(compare(ra,rb,'floor',left,.2),-Infinity);
assert.equal(compare(ra,rb,'floor',right,.2),-Infinity);
assert.equal(compare(ra,rb,'sweep',left,.2,right,.2),false);
assert.equal(compare(ra,rb,'sweep',left.clone().setY(5),.2,right.clone().setY(5),.2),true);
// A cell maximum must include nonterminal triangles, even on exact boundaries.
const layered=triangle([[0,3,0],[1,3,0],[0,3,1],[0,-2,0],[1,-2,0],[0,-2,1]]);
const [la,lb]=pair(layered);
for(const y of [3,3+1e-10,3-1e-10])compare(la,lb,'mayReach',0,1,0,1,y);
const radiusMarker='node.maxY+r < minY';
assert(source.includes(radiusMarker));
const radiusMutant=await load(source.replace(radiusMarker,'node.maxY+Math.min(ar,br) < minY'),'radiusMutant');
globalThis.__terrainRangeTrace=[];
assert.equal(radiusMutant.createTerrainEnvelope(flat).sweep(center,.1,center,2),true,'unsafe min-radius range mutant reproduces false clearance');
const endpointMarker='maxX=Math.max(a.x,b.x)+r+1e-8';
assert(source.includes(endpointMarker));
const endpointMutant=await load(source.replace(endpointMarker,'maxX=a.x+r+1e-8'),'endpointMutant');
globalThis.__terrainRangeTrace=[];
assert.equal(endpointMutant.createTerrainEnvelope(ridge).sweep(left,.2,right,.2),true,'endpoint-only range mutant misses between-endpoint ridge');
const heightMarker='node.maxY = Math.max(node.maxY, t[11]);';
assert(source.includes(heightMarker));
const heightMutant=await load(source.replace(heightMarker,'node.maxY = t[11];'),'heightMutant');
assert.equal(heightMutant.createTerrainEnvelope(layered).mayReach(0,1,0,1,3),false,'last-triangle height mutant misses earlier high surface');
const {flat:flatScans,ordered:orderedScans}=globalThis.__terrainRangeScans;
assert(orderedScans.floor+orderedScans.sweep<flatScans.floor+flatScans.sweep,'actual candidate enumeration removed');
console.log(JSON.stringify({pass:true,queries,exactPredicateOrder:true,flatScans,orderedScans,
 minRadiusMutantKilled:true,endpointOnlyMutantKilled:true,lastHeightMutantKilled:true}));
