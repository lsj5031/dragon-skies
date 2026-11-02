// CPU-only: node tools/membrane-evaluation-regression.mjs OUTPUT_DIR [IMMUTABLE_6C_BASELINE_DIR]
import {registerHooks} from 'node:module';
const target=new URL('./nonlinear-intratick-regression.mjs',import.meta.url).href;
const prefix=String.raw`
const evaluationEntries=new Map();
const copyEvaluationInput=value=>{
 if(value?.clone)return value.clone();
 if(ArrayBuffer.isView(value))return value.slice();
 if(Array.isArray(value))return value.map(copyEvaluationInput);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,copyEvaluationInput(v)]));
 return value;
};
for(const membrane of d.wings.flatMap(w=>[w.mem,w.memArm])){
 const update=membrane.update;
 membrane.update=function(ribs,options,dt){
  const evaluate=this.captureEvaluation(ribs,options,dt);
  const inputs={ribs:copyEvaluationInput(ribs),options:copyEvaluationInput(options),dt};
  const result=update.call(this,ribs,options,dt);
  evaluationEntries.set(this,{evaluate,inputs,expected:this.geometry.clone()});
  return result;
 };
}`;
const suffix=String.raw`
{
 const {smoothstep}=await import(root+'/src/dragon/util.js');
 const sheets=d.wings.flatMap(w=>[w.mem,w.memArm]);
 assert.equal(evaluationEntries.size,4);
 function geometryEqual(a,b){
  assert.deepEqual(a.index.array,b.index.array);
  for(const k of Object.keys(b.attributes))assert.deepEqual(a.attributes[k].array,b.attributes[k].array,k);
  assert.deepEqual(a.boundingSphere,b.boundingSphere);
 }
 function liveState(){
  return {clock:d.flight.t,controls:{...d.flight.controls},target:{...d.flight._target},
   root:d.flight.position.toArray(),quaternion:d.flight.quaternion.toArray(),support:d._supportBlend,
   sheets:sheets.map(m=>({fields:copyEvaluationInput(Object.fromEntries(
    ['_prev','_cur','_lagOrigin','_lagNormal','_lagAxis','_lagTangent','_hingeReady','_palette','_lagShape','_tmp','_dir'].map(k=>[k,m[k]]))),
    attributes:Object.fromEntries(Object.entries(m.geometry.attributes).map(([k,a])=>[k,{array:a.array.slice(),version:a.version}])),
    sphere:m.geometry.boundingSphere.clone()}))};
 }
 const originalState=liveState(),originalWorld=actorTriangles(d.group);
 const reference=process.argv[3]?readFileSync(process.argv[3]+'/accepted.f64'):null;
 if(reference){
  const saved=JSON.parse(readFileSync(process.argv[3]+'/ownership-blocker.json','utf8'));
  assert.equal(createHash('sha256').update(reference).digest('hex'),saved.buffers.accepted);
  const oldParts=execFileSync('git',['-C',root,'show','6c6dd42:src/dragon/parts.js']);
  assert.equal(createHash('sha256').update(oldParts).digest('hex'),saved.sourceSha256['src/dragon/parts.js']);
  assert.equal(Buffer.compare(Buffer.from(originalWorld.buffer),reference),0,'Normal accepted tick must match immutable6c baseline');
 }
 const replacements=()=>{
  const map=new Map();
  for(const wing of d.wings)for(const membrane of [wing.mem,wing.memArm]){
   const entry=evaluationEntries.get(membrane),geometry=entry.evaluate();
   geometryEqual(geometry,entry.expected);
   if(membrane===wing.memArm){
    const p=geometry.attributes.position;
    for(let col=0;col<membrane.totalCols;col++)for(let row=0;row<3;row++){
     const at=col*membrane.spans+row,rootWeight=1-smoothstep(0,.14,row/(membrane.spans-1));
     p.setX(at,p.getX(at)*(1-.28*rootWeight));
    }
    geometry.computeVertexNormals();geometry.computeBoundingSphere();
   }
   map.set(membrane.geometry,geometry);
  }
  return map;
 };
 function worldBuffer(map){
  const data=new Float64Array(79088*9),v=new T.Vector3();let at=0;
  d.group.traverseVisible(o=>{if(!o.isMesh)return;
   const g=map.get(o.geometry)??o.geometry,p=g.attributes.position,idx=g.index;
   for(let i=0;i<(idx?.count??p.count);i++){
    v.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld);
    data[at++]=v.x;data[at++]=v.y;data[at++]=v.z;
   }
  });assert.equal(at,data.length);return data;
 }
 const firstMap=replacements(),first=worldBuffer(firstMap);
 const secondMap=replacements(),second=worldBuffer(secondMap);
 assert.deepEqual(first,originalWorld);assert.deepEqual(second,first);
 writeFileSync(out+'evaluated-first.f64',Buffer.from(first.buffer));
 writeFileSync(out+'evaluated-second.f64',Buffer.from(second.buffer));
 assert.deepEqual(liveState(),originalState);
 for(const map of [firstMap,secondMap])for(const g of map.values())g.dispose();
 const branchRows=[];
 const entry=evaluationEntries.get(sheets[0]),layout={ribs:sheets[0].ribs,spans:sheets[0].spans,cols:sheets[0].cols};
 for(const mode of ['uninitialized','positive','zero','negative','no-hinge','hinge-reentry']){
  const membrane=new sheets[0].constructor(layout),inputs=copyEvaluationInput(entry.inputs);
  const initialOptions=copyEvaluationInput(inputs.options);
  if(mode==='hinge-reentry')delete initialOptions.hinge;
  if(mode!=='uninitialized')membrane.update(inputs.ribs,initialOptions,h);
  if(mode==='no-hinge')delete inputs.options.hinge;
  const dt=mode==='zero'?0:mode==='negative'?-h:h;
  const beforeState=copyEvaluationInput(Object.fromEntries(
   ['_prev','_cur','_lagOrigin','_lagNormal','_lagAxis','_lagTangent','_hingeReady','_palette'].map(k=>[k,membrane[k]])));
  const evaluate=membrane.captureEvaluation(inputs.ribs,inputs.options,dt);
  const a=evaluate(),b=evaluate();geometryEqual(a,b);
  assert.deepEqual(copyEvaluationInput(Object.fromEntries(Object.keys(beforeState).map(k=>[k,membrane[k]]))),beforeState);
  membrane.update(inputs.ribs,inputs.options,dt);geometryEqual(a,membrane.geometry);
  const saved=a.attributes.position.array.slice();
  inputs.ribs[1][1].x+=.12;inputs.options.sag+=.2;inputs.options.hingeSide*=-1;
  const c=evaluate();assert.deepEqual(c.attributes.position.array,saved,'Capture must own target/phase input values');
  const phaseChanged=membrane.captureEvaluation(inputs.ribs,inputs.options,dt)();
  assert.notDeepEqual(phaseChanged.attributes.position.array,saved,'Evaluator must recompute changed target/phase, not freeze vertices');
  a.attributes.position.array[0]+=1;
  const isolated=evaluate();assert.deepEqual(isolated.attributes.position.array,saved);
  for(const g of [a,b,c,phaseChanged,isolated,membrane.geometry])g.dispose();
  branchRows.push({mode,repeatable:true,liveStateUntouched:true,inputIsolation:true,phaseSensitive:true});
 }
 assert.deepEqual(liveState(),originalState);
 const sha=v=>createHash('sha256').update(Buffer.from(v.buffer,v.byteOffset,v.byteLength)).digest('hex');
 const report={status:'PURE_CAPTURED_MEMBRANE_EVALUATION_PASS',actorTriangles:79088,
  partsSha256:createHash('sha256').update(readFileSync(root+'/src/dragon/parts.js')).digest('hex'),
  worldSha256:sha(first),secondSha256:sha(second),acceptedSha256:sha(originalWorld),
  referenceParity:reference?'EXACT_6C_BASELINE_PASS':'NOT_REQUESTED',
  liveStateUntouched:true,branches:branchRows,scope:'Membrane transition evaluation only; no continuous flight/sweep claim'};
 writeFileSync(out+'membrane-evaluation.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
}`;
registerHooks({load(url,context,next){
 const r=next(url,context);if(url!==target)return r;
 const source=String(r.source),marker='collision.beginStep(d.flight);d.update(h);';
 if(!source.includes(marker))throw Error('Accepted-tick capture owner missing');
 return {...r,source:source.replace(marker,prefix+'\n'+marker)+'\n'+suffix};
}});
await import(target);
