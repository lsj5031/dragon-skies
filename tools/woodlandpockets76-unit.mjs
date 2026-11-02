import test from 'node:test';
import assert from 'node:assert/strict';
import {anchors76,pocketCoverage76,placements76} from '../src/assettrial/canopysource76-pockets.js';
const roots=[[24,584],[18.8,580],[28.5,579],[5,578],[43,576],[10,557],[34,553]].map(([x,z])=>({kind:'fir',x,z}));
const contacts=Array.from({length:75},(_,i)=>({x:40+(i%5),z:555+Math.floor(i/5)})),anchors=anchors76(roots,contacts);
test('tight contact-only pockets remove strip assignments and remain zero at/outside boundary',()=>{
 assert.equal(anchors.filter(a=>a.root).length,7);
 for(const [x,z] of [[-7,580],[57,580],[24,546],[24,603],[-8,550],[70,620]])assert.deepEqual(pocketCoverage76(x,z,anchors),[0,0,0,0]);
 assert.deepEqual(pocketCoverage76(16,573,anchors),[0,0,0,0]);
 assert(pocketCoverage76(24,584,anchors).some(a=>a>.1));
 for(let x=-7;x<57;x++)for(let z=546;z<603;z++)assert(pocketCoverage76(x,z,anchors).every(a=>a>=0&&a<=.58));
 assert.throws(()=>anchors76([],contacts),/requires actual roots/);
 assert.throws(()=>anchors76(roots,[]),/requires actual roots/);
});
test('exactly192clustered ferns cover every actual root, with variable native-scale yaw/size and96rock-contact plants',()=>{
 const points=placements76(anchors,()=>9);
 assert.equal(points.length,192);assert.equal(points.filter(p=>p.rockContact).length,96);
 assert(points.every(p=>p.y===8.965&&p.scale>=.65&&p.scale<=1.55));
 for(const root of roots)assert(points.some(p=>!p.rockContact&&Math.hypot(p.x-root.x,p.z-root.z)<1.6),'unserved root '+JSON.stringify(root));
 assert(new Set(points.map(p=>p.yaw)).size>180);assert(new Set(points.map(p=>p.scale)).size>180);
 assert.deepEqual(points,placements76(anchors,()=>9));
});
test('irregular boundaries vary across angular samples, not uniform circular halos',()=>{
 const a=[{x:24,z:584,root:true,group:0,radius:2.5}],v=[];
 for(let i=0;i<24;i++){const t=i*Math.PI/12;v.push(pocketCoverage76(24+Math.cos(t)*2.1,584+Math.sin(t)*2.1,a)[0]);}
 assert(Math.max(...v)-Math.min(...v)>.06);
});
