import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createCollision} from '../src/world/collision.js';
import {trianglesWithinSkin} from '../src/world/triangle-contact.js';
import {installPlatform} from './fromstart73-platform.mjs';
const repo=new URL('..',import.meta.url).pathname,platform={};
installPlatform(repo,platform);
const {Dragon}=await import('../src/dragon/dragon.js');
const baselineSource=execFileSync('git',['-C',repo,'show','65e63013d4b064135ed8dd7df8a0ba595344cbfc:src/world/collision.js'],{encoding:'utf8'});
const baseline=(await import('data:text/javascript;base64,'+Buffer.from(baselineSource.replace("from 'three'","from "+JSON.stringify(import.meta.resolve('three')))).toString('base64'))).createCollision;
const triangle=points=>new T.Triangle(...points.map(p=>new T.Vector3(...p)));
const plane=triangle([[-2,-2,0],[2,-2,0],[0,2,0]]);
assert(trianglesWithinSkin(plane,triangle([[0,0,-1],[0,0,1],[3,0,1]]),.03),'edge through face');
assert(trianglesWithinSkin(plane,triangle([[-3,0,0],[3,0,0],[0,3,0]]),.03),'coplanar crossing');
assert(!trianglesWithinSkin(plane,triangle([[-2,-2,.031],[2,-2,.031],[0,2,.031]]),.03),'unchanged3cm skin');
assert(trianglesWithinSkin(plane,triangle([[-2,-2,.029],[2,-2,.029],[0,2,.029]]),.03));
assert(trianglesWithinSkin(plane,triangle([[0,0,0],[0,0,0],[0,0,0]]),.03),'degenerate point');
assert(!trianglesWithinSkin(plane,triangle([[0,0,2],[0,0,2],[0,0,2]]),.03));
function passage(factory, margin = .031) {
 const d=new Dragon({lod:'near',behaviour:'player',seed:2.1,start:new T.Vector3(0,30,0),ground:()=>0});
 d.update(0);d.group.updateMatrixWorld(true);
 const vertices=[];let meshes=0,triangles=0;
 d.group.traverseVisible(m=>{if(!m.isMesh)return;meshes++;const p=m.geometry.attributes.position;triangles+=(m.geometry.index?.count??p.count)/3;for(let i=0;i<p.count;i++)vertices.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld));});
 assert.equal(meshes,70);assert.equal(triangles,79088);
 const bounds=new T.Box3().setFromPoints(vertices),center=bounds.getCenter(new T.Vector3());
 const radius=Math.max(...vertices.map(p=>Math.hypot(p.x-center.x,p.y-center.y)));
 const segments=64,inner=(radius+margin)/Math.cos(Math.PI/segments),outer=inner+.3,length=bounds.max.z-bounds.min.z+20;
 const geometry=new T.LatheGeometry([[inner,-length/2],[outer,-length/2],[outer,length/2],[inner,length/2],[inner,-length/2]].map(p=>new T.Vector2(...p)),segments).rotateX(Math.PI/2);
 const log=new T.Mesh(geometry);log.position.copy(center);log.updateMatrixWorld(true);
 const p=geometry.attributes.position,idx=geometry.index;let clearance=Infinity;
 for(let i=0;i<idx.count;i+=3){const ps=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,idx.getX(i+k)));if(!ps.every(v=>Math.abs(Math.hypot(v.x,v.y)-inner)<1e-4))continue;ps.forEach(v=>v.applyMatrix4(log.matrixWorld));const plane=new T.Plane().setFromCoplanarPoints(...ps);if(plane.distanceToPoint(center)<0)plane.negate();for(const v of vertices)clearance=Math.min(clearance,plane.distanceToPoint(v));}
 assert(margin > 0 ? clearance > .031 : clearance < 0);assert(Math.min(bounds.min.z-(center.z-length/2),center.z+length/2-bounds.max.z)>9.9);
 const c=factory({sources:[log]}),f=d.flight,root=f.position.toArray();assert(c.nearest(f.position,3.4)<0);assert(!c.insideAbove(f.position));c.beginStep(f);assert.equal(c.resolve(f,1/120),null);
 const started=performance.now(),envelope=c.protectObject(d.group,f);
 return {meshes,triangles,vertices:vertices.length,clearance,root,beforeHash:createHash('sha256').update(JSON.stringify(vertices.map(p=>p.toArray()))).digest('hex'),after:f.position.toArray(),envelope,elapsedMs:performance.now()-started};
}
const red=passage(baseline),green=passage(createCollision);
const touching=passage(createCollision,-.01);
assert(touching.envelope.pushes>0 && touching.envelope.displacement>0,'Actual70-mesh wall penetration must still respond');
assert.equal(red.envelope.pushes,12);assert(red.envelope.recovering);assert(red.envelope.displacement>.04);
assert.equal(red.beforeHash,green.beforeHash);assert.equal(red.clearance,green.clearance);
assert.equal(green.envelope.spheres,red.envelope.spheres);assert.equal(green.envelope.maxRadius,red.envelope.maxRadius);
assert.equal(green.envelope.pushes,0);assert.equal(green.envelope.displacement,0);assert(!green.envelope.recovering);assert(!green.envelope.narrowphase.exhausted);assert(green.envelope.narrowphase.pairs>0);assert(green.envelope.narrowphase.discharged>0);
function localCase(repetitions, x) {
 const solid=[];for(let i=0;i<repetitions;i++)solid.push(-1,0,-1,1,0,-1,0,0,1);
 const wall=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(solid,3)));wall.position.y=5;
 const c=createCollision({sources:[wall]}),g=new T.Group(),mesh=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([6,x,0,6.5,x,0,6,x,.5],3)));g.add(mesh);
 const f={position:new T.Vector3(-6,5,0),state:{},speed:20,pitch:0,verticalSpeed:0,targetAlt:5};g.position.copy(f.position);c.beginStep(f);
 return {result:c.protectObject(g,f),accepted:f.position.toArray()};
}
const contact=localCase(1,0);assert(contact.result.pushes>0,'Actual off-root triangle contact remains protected');
const exhausted=localCase(66000,-.04);assert(exhausted.result.narrowphase.exhausted,JSON.stringify(exhausted));assert.equal(exhausted.result.narrowphase.work,65536);assert(exhausted.result.pushes>0,'Exhaustion must retain conservative response');
const result={passed:true,red,green,touching,contact,exhausted,primitiveCases:6,scope:'Ordinary endpoint response only. Opt-in posed support/transaction and all existing continuous sweeps are unchanged. Synthetic hollow log is not natural world traversal.',sourceSha256:createHash('sha256').update(readFileSync(repo+'/src/world/collision.js')).digest('hex')};
if(process.argv[2])writeFileSync(process.argv[2]+'/passage-contact.json',JSON.stringify(result,null,2));
console.log(JSON.stringify(result));
