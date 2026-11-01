import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=resolve(import.meta.dirname,'..'),out=resolve(process.argv[2]);
const sha=b=>createHash('sha256').update(b).digest('hex');
const reports={};
for(const [name,file] of Object.entries({
 candidate:'candidate/candidate.json',checks:'baseline-checks/forest-checks.json',
 detail:'baseline-detail/detail-checks.json',late:'baseline-late/late-decode.json',
 failures:'failures/failures.json',play:'play-retry/play.json',boundary:'boundary/boundary.json',source:'source-verified.json'
})){
 const report=JSON.parse(readFileSync(resolve(out,file)));
 assert.equal(report.pass,true,name);reports[name]=report;
}
for(const [name,count] of Object.entries({candidate:21,checks:18,detail:5,late:2,failures:5,play:3,boundary:2}))
 assert.equal(reports[name].checks.length,count,name);
const captures=[...reports.candidate.captures,...reports.boundary.captures,...reports.play.ordered,reports.play.capture];
for(const c of captures){
 const bytes=readFileSync(c.file);assert.equal(bytes.readUInt32BE(16),1600);assert.equal(bytes.readUInt32BE(20),900);
 assert.equal(sha(bytes),c.sha256);
}
assert.equal(reports.candidate.captures.length,9);
assert.equal(reports.play.ordered.length,2);
assert.notDeepEqual(reports.play.ordered[0].state.position,reports.play.ordered[1].state.position);
assert(reports.play.ordered[1].state.time>reports.play.ordered[0].state.time+1.9);
const protectedChanges=execFileSync('git',['diff','--name-only','d9d2231f6848373233579f8ca30bb155b7b19c02'],{cwd:root,encoding:'utf8'})
 .trim().split('\n').filter(Boolean);
assert(protectedChanges.every(p=>p.startsWith('src/assettrial/canopysource64')||p.startsWith('tools/woodlanddepth68-')));
const materials={};
for(const asset of ['grass001','forest_floor','grass_path_2']){
 const base=resolve(root,'public/ground-trial',asset);
 const provenance=JSON.parse(readFileSync(resolve(base,'provenance.json')));
 for(const f of provenance.downloads)assert.equal(sha(readFileSync(resolve(base,f.file))),f.sha256);
 materials[asset]=provenance;
}
const glb=readFileSync(resolve(root,'public/canopysource64/fir_b_author_lod1.glb'));
const jsonLength=glb.readUInt32LE(12),gltf=JSON.parse(glb.subarray(20,20+jsonLength));
const binary=20+jsonLength+8;
for(const primitive of gltf.meshes[0].primitives){
 const a=gltf.accessors[primitive.attributes.COLOR_0],v=gltf.bufferViews[a.bufferView];
 assert.equal(a.componentType,5121);assert.equal(a.type,'VEC4');
 for(let i=0;i<a.count;i++)for(let j=0;j<4;j++)
  assert.equal(glb[binary+(v.byteOffset??0)+(a.byteOffset??0)+i*(v.byteStride??4)+j],255);
}
assert(gltf.materials.every(m=>m.doubleSided&&m.pbrMetallicRoughness.metallicFactor===0&&m.normalTexture));
const sourceActors={
 runtimePBR:gltf.materials,
 vertexColor:'COLOR_0 is uniformly white including alpha on every source primitive; no accidental dark vertex multiplier',
 authorGraph:'Original author-inspection.json: twig diffuse feeds Value .8 then noise/color mix; source normal and roughness; additive masked Translucent BSDF. Portable export explicitly omits those Blender-only actors.',
 alpha:'Unchanged embedded source alpha, alphaHash true/depthWrite true/alphaTest 0; original UV/alpha roundtrip verified separately',
 decision:'No incorrect needle texture/material correspondence found. Do not recolor or alter source PBR. Extend maintained source instancing and ground material masks instead.'
};
const walk=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(resolve(d,e.name)):[resolve(d,e.name)]);
for(const file of walk(resolve(root,'dist'))){
 assert(!/canopysource64|woodlanddepth68|forest_floor|grass001|forestasset63/.test(relative(resolve(root,'dist'),file)));
 if(file.endsWith('.js'))assert(!/woodland68|createCanopy64|forest_floor/.test(readFileSync(file,'utf8')));
}
const init=JSON.parse(readFileSync(resolve(out,'active.json')));
const first=reports.candidate.captures.find(c=>c.name==='first-candidate-whole');
const firstSeconds=(Date.parse(first.utc)/1000-init.started_at);
assert(firstSeconds<480,'first original rendered artifact within eight minutes');
writeFileSync(resolve(out,'integrity.json'),JSON.stringify({
 pass:true,utc:new Date().toISOString(),firstSeconds,captures:captures.map(c=>({file:c.file,sha256:c.sha256})),
 checks:Object.fromEntries(Object.entries(reports).map(([name,r])=>[name,r.checks?.length??true])),
 protectedChanges,materials,sourceActors,depth:reports.candidate.depth,
 limits:'No CG self-award, native GPU/FPS claim, gate change or production acceptance. Far unmasked mint trees and dark portable needles remain.'
},null,2));
console.log(JSON.stringify({pass:true,firstSeconds,captures:captures.length,protectedChanges,checks:Object.fromEntries(Object.entries(reports).map(([n,r])=>[n,r.checks?.length??true]))}));
