import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';

const source=readFileSync(process.argv[2]??new URL('../src/world/collision.js',import.meta.url),'utf8');
let serial=0;
async function load(text){
 const state={calls:0,hits:0,proofs:0,probe:null},key='__terrainProof'+serial++;
 globalThis[key]=state;
 text=text.replace("from 'three'",`from '${import.meta.resolve('three')}'`)
  .replace("from './triangle-contact.js'",`from '${new URL('../src/world/triangle-contact.js',import.meta.url)}'`)
  .replace('function sweptSourceTerrain(s, old, end, ground, spend, stats) {',
   'function sweptSourceTerrain(s, old, end, ground, spend, stats) { __state.calls++;')
  .replace('    const sweptClear = (shift, lift) => {',
   '    const sweptClear = (shift, lift) => { __state.proofs++;')
  .replace('clearSweep[3] === extra) return true;',
   'clearSweep[3] === extra) { __state.hits++; return true; }')
  .replace('    let terrainLift = 0, blocked = false, recovering = false;',
   '    if (__state.probe) __state.probe(sweptClear);\n    let terrainLift = 0, blocked = false, recovering = false;');
 text=`const __state=globalThis['${key}'];\n`+text;
 return {create:(await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'))).createCollision,state};
}
const uncached=source.replace('if (clearSweep &&','if (false && clearSweep &&');
assert.notEqual(uncached,source,'completed proof reuse is present');
const candidate=await load(source),reference=await load(uncached);
const triangle=points=>new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3)));
function measure(loaded){
 const terrain=triangle([-2,0,-2,2,0,-2,0,0,2,5,2,5,6,2,5,5,2,6]);
 const group=new T.Group();group.add(triangle([0,.043,0,0,.043,0,0,.043,0]));
 group.children[0].geometry.attributes.position.setUsage(T.DynamicDrawUsage);
 const api=loaded.create({terrain,sources:[]});
 const f={position:new T.Vector3(),perched:true,speed:0,verticalSpeed:0,targetAlt:0,state:{}};
 const rows=[];
 for(let i=0;i<3;i++){api.beginStep(f);group.position.copy(f.position);const r=api.protectObject(group,f);
  const response={...r};for(const k of ['ms','buildMs','solveMs'])delete response[k];rows.push({response,root:f.position.toArray()});}
 return rows;
}
const actual=measure(candidate),expected=measure(reference);
assert.deepEqual(actual,expected,'single translated endpoint retains full response and root');
assert(candidate.state.calls<reference.state.calls,'completed proof reuse removes actual source queries');
assert(candidate.state.hits>0);
const work={candidate:{...candidate.state,probe:undefined},reference:{...reference.state,probe:undefined}};
function probe(loaded){
 const terrain=triangle([-2,.5,-2,2,.5,-2,0,.5,2,5,2,5,6,2,5,5,2,6,
  .48,1,-.02,.52,1,-.02,.5,1,.02]);
 const group=new T.Group();group.add(triangle([0,1,0,0,1,0,0,1,0]));
 group.children[0].geometry.attributes.position.setUsage(T.DynamicDrawUsage);
 const api=loaded.create({terrain,sources:[]});
 const f={position:new T.Vector3(),perched:true,speed:0,verticalSpeed:0,targetAlt:0,state:{}};
 api.beginStep(f);api.protectObject(group,f);
 let answers;
 loaded.state.probe=sweep=>{answers=[sweep(new T.Vector3(),0),
  sweep(new T.Vector3(1,0,0),0),sweep(new T.Vector3(0,-1,0),0),
  sweep(new T.Vector3(0,1e16,0),-1e16),sweep(new T.Vector3(0,1e16,0),-1e16)];};
 try{api.beginStep(f);api.protectObject(group,f);}finally{loaded.state.probe=null;}
 assert.deepEqual(answers,[true,false,false,false,false],
  'changed X/Y, non-associative offsets and repeated failed proofs cannot reuse a clear answer');
}
probe(reference);probe(candidate);
const fixture=readFileSync(new URL('./terrain-history-sweep-regression.mjs',import.meta.url),'utf8');
const run=Function('T','assert',fixture.slice(fixture.indexOf('function run('),fixture.indexOf('\nconst create='))+'\nreturn run;')(T,assert);
const crossing=run(candidate.create,true,true);
assert(crossing.at(-1).response.blocked,'true between-endpoint turn/deformation remains blocked');
const bounded=await load(source.replace('budget: 65536','budget: 2'));
assert(run(bounded.create,true).at(-1).response.recovering,'partial finite work stays recovering');
const mutants=[
 ['ignore-x',source.replace('clearSweep[0] === shift.x','true'),probe],
 ['ignore-y',source.replace('clearSweep[1] === y','true'),probe],
 ['reassociate-offsets',source.replace('const y = shift.y === 0 ? lift : shift.y, extra = shift.y === 0 ? 0 : lift;',
  'const y = shift.y + lift, extra = 0;'),probe],
 ['cache-failure',source.replace('if (!sweptSourceTerrain(s, old, point, ground, spendNarrowphase, terrainSweep)) return false;',
  'if (!sweptSourceTerrain(s, old, point, ground, spendNarrowphase, terrainSweep)) { clearSweep = [shift.x,y,shift.z,extra]; return false; }'),probe],
 ['cross-pose',source.replace('    let clearSweep;\n','').replace('  const legacyWorldCover = [];',
  '  let clearSweep;\n  const legacyWorldCover = [];'),loaded=>{
   assert(run(loaded.create,true,true).at(-1).response.blocked);
  }],
];
const killed=[];
for(const [name,mutated,check]of mutants){
 assert.notEqual(mutated,source,name+' applies');let failed=false;
 try{check(await load(mutated));}catch(error){if(!(error instanceof assert.AssertionError))throw error;failed=true;}
 assert(failed,name+' must be detected');killed.push(name);
}
console.log(JSON.stringify({pass:true,work,changedOffsetsProtected:true,floatingPointOrderProtected:true,
 failedProofNotCached:true,trueTurnCrossingBlocked:true,budgetRecovery:true,mutantsKilled:killed,nativeAcceptance:false}));
