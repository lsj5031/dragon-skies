import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';

const out=resolve(process.argv[2]),route=process.argv[3]??'edge';
const recovery=process.argv[4]==='recovery',direct=process.argv[4]==='direct'||recovery;
assert(['edge','z'].includes(route));mkdirSync(out,{recursive:true});
const base=new URL('slopeflow49-game.mjs',import.meta.url);
let source=readFileSync(base,'utf8');
const replace=(a,b)=>{assert(source.includes(a),a);source=source.replace(a,b);};
replace("const out=resolve(process.argv[2]);",`const out=${JSON.stringify(out)};`);
// Preserve the existing facility resolution when executing the recorded adapter.
source=source.replace(".replaceAll('import.meta.url','facilityURL')",
  ".replaceAll('__FACILITY_META__','facilityURL')");
source=source.replaceAll('import.meta.url',JSON.stringify(base.href))
  .replace('__FACILITY_META__','import.meta.url');
source=source.replaceAll('5298','5300');
source=source.replaceAll('/tools/slopeflow49-fixture.mjs','/tools/slopeedge50-fixture.mjs');
replace("__teleport(-650,104,445,0);",route==='edge'?
  "__teleport(-532,104,445,0);":"__teleport(-650,128,503,0);");
replace("body:body\n",`body:body\n`); // Guard the inherited interception anchor.
// The inherited registration-height check is slope-specific. For z, measure
// the original flat registration point, never substitute an infinite plane.
if(route==='z'){
  replace("const points=Array.from(m.geometry.attributes.position.array);",
    "const points=m.children.map(c=>Array.from(c.geometry.attributes.position.array));");
  replace("const measured=[-50,0,50].map(dz=>({z:500+dz,height:__world.collision.contactHeight(-650,500+dz,150),",
    "const measured=[1,2,3].map(dz=>({z:500+dz,height:__world.collision.contactHeight(-650,500+dz,150),");
  replace("report.fixture.measured[2].height>report.fixture.measured[0].height",
    "report.fixture.measured.every(p=>p.height===120)");
  replace("index:Array.from(m.geometry.index.array),",
    "index:m.children.map(c=>Array.from(c.geometry.index.array)),");
  replace("'/tools/slopeedge50-fixture.mjs'","'/tools/slopeedge50-fixture.mjs'");
  replace("await page.keyboard.down('w');await step(60);await page.keyboard.up('w');",
    "await page.keyboard.down('w');await step(12);await page.keyboard.up('w');");
}
if(direct) {
  assert.equal(route,'z');
  replace("report.fixture=await page.evaluate(()=>{","report.fixture=await page.evaluate(async()=>{");
  replace("a.setExactEnabled(true);a.setFoldEnabled(true);",
    `a.setExactEnabled(true);a.setFoldEnabled(true);
    const {createBlockedPerchRecovery}=await import('/src/assettrial/blockedperch50.js');
    window.__recovery50=createBlockedPerchRecovery(d);
    window.__recovery50.setEnabled(${recovery});window.__recoveryTime=__setTime(0);`);
  replace("const e=__world.collision.lastEnvelope,c=d.controls;",
    "const e=__world.collision.lastEnvelope,c=d.controls; const now=__setTime(0); __recovery50.observe(e,now-__recoveryTime);__recoveryTime=now;");
  const begin=source.indexOf('const flow=`'),end=source.indexOf('`;\nsource=source.slice',begin);
  assert(begin>0&&end>begin);
  const flow=`
  await capture('00-actualgame-airborne-entry');
  await page.evaluate(()=>__dragon.instance.flight.perch());
  await step(240);await capture('02-first-settled');
  await step(480);await capture('02-first-sustained');
  report.firstLanding=false;
  report.directControllerPerch=true;
  if(await page.evaluate(()=>__dragon.instance.flight.perched))await page.keyboard.press('e');
  await step(24);await capture('03-takeoff-request');
  const heading=await page.evaluate(()=>__dragon.instance.flight.heading);
  await page.keyboard.down('a');await step(120);await page.keyboard.up('a');await capture('04-trusted-turn');
  check('trusted turning changes actual heading',await page.evaluate(h=>Math.abs(__dragon.instance.flight.heading-h)>.01,heading));
  await page.evaluate(()=>__dragon.instance.flight.perch());
  await step(240);await capture('05-second-settled');
  report.observations=await page.evaluate(()=>__flowRows);
  report.physical=await page.evaluate(()=>__physicalRows);
  report.trusted=await page.evaluate(()=>__flowTrusted);
  report.recovery=await page.evaluate(()=>__recovery50.state);
  check('complete finite sampled geometry safe, no hidden meshes',report.physical.every(r=>r.physical.clear&&r.physical.triangles===79088&&r.physical.hidden===0));
  check('trusted input and no page errors',report.trusted.length>0&&report.trusted.every(r=>r.trusted)&&report.errors.length===0);
  const settled=report.captures.filter(c=>c.name.endsWith('settled'));
  check('original 0-30mm paw contact gate remains unchanged',settled.length===2&&settled.every(c=>c.state.contacts.allInBand),settled.map(c=>c.state.contacts));
  report.progress={observations:report.observations.length,rejected:report.observations.filter(r=>r.envelope.poseRejected).length,
    presentedWingSignatures:new Set(report.observations.map(r=>JSON.stringify(r.wing))).size,
    presentedPoseHashes:new Set(report.captures.map(c=>c.state.presentedPoseSHA256)).size};
  report.status=report.checks.every(c=>c.passed)?'PASS':'FAIL';save();
  assert.equal(report.status,'PASS','original unresolved contact gate retained; inspect separate recovery regression');
`;
  source=source.slice(0,begin)+'const flow=`'+flow+source.slice(end);
}
if(process.argv[4]==='depart') {
  assert.equal(route,'edge');
  replace("check('natural second landing',await page.evaluate(()=>__dragon.instance.flight.perched),report.secondRequest);",
    "check('natural second landing',report.captures.some(c=>c.name==='05-second-settled'&&c.state.perched),report.secondRequest);");
  replace("  report.observations=await page.evaluate(()=>__flowRows);",`
  await page.keyboard.press('e');await step(24);
  await page.keyboard.down('a');
  for(let i=0;i<12;i++){
    await step(120);
    if(await page.evaluate(()=>__dragon.instance.flight.position.x>-527))break;
  }
  await page.keyboard.up('a');await capture('06-finite-edge-departure');
  await step(60);await capture('07-outside-finite-footprint');
  report.edgeDeparture=await page.evaluate(()=>({root:__dragon.instance.flight.position.toArray(),
    physical:__slope49.witness(__dragon.instance.group),contacts:__slope49.contacts(__dragon.instance.group)}));
  check('actual root crossed finite x=-530 boundary, no outside contact award',
    report.edgeDeparture.root[0]>-530&&!report.edgeDeparture.contacts.allInBand,report.edgeDeparture);
  report.observations=await page.evaluate(()=>__flowRows);`);
}
// Forward scenario to the actual game URL in the generated inherited facility.
replace(".replaceAll('5292','5300')",
  `.replaceAll('5292','5300').replace('advance=contact','advance=contact&scenario=${route}')`);
replace("const s=__slope49.surface,m=__slope49.mesh;",
  "const s=__slope49.surface,m=__slope49.mesh;");
replace("surface:{...s,center:s.center.toArray(),u:s.u.toArray(),v:s.v.toArray(),normal:s.normal.toArray()},",
  "surfaces:__slope49.surfaces.map(s=>({...s,center:s.center.toArray(),u:s.u.toArray(),v:s.v.toArray(),normal:s.normal.toArray()})),surface:{...s,center:s.center.toArray(),u:s.u.toArray(),v:s.v.toArray(),normal:s.normal.toArray()},");
replace("if(name.endsWith('settled')){","if(!name.endsWith('contact-close')){");
replace("branch:'cg/slopeflow49-20261101',base:'104724cbe07c2b2188f7dce4c9889abf4db2b14e'",
  "branch:'cg/slopeedge50-20261101',base:'8a1d959e9cffbc1ba6b759dd21b78941d524a0db'");
replace("'tools/slopeflow49-game.mjs','tools/slopeflow49-fixture.mjs'",
  "'tools/slopeedge50-game.mjs','tools/slopeedge50-fixture.mjs','tools/slopeflow49-game.mjs','tools/slopeflow49-fixture.mjs'");
const hash=b=>createHash('sha256').update(b).digest('hex');
const original='/Users/liu/Code/.task-runs/wingsoffire-cg-20261031/A/contactaccept48/physical-hierarchy/physical.json';
const prior=JSON.parse(readFileSync(original));
assert.deepEqual(prior.fixtures[1].start,[0,28,3]);
assert.deepEqual(prior.fixtures[1].surfaces[1].center,[0,21,8]);
writeFileSync(resolve(out,'route.json'),JSON.stringify({route,started:new Date().toISOString(),
  originalReport:{path:original,sha256:hash(readFileSync(original)),fixture:prior.fixtures[1].name,
    start:prior.fixtures[1].start,surfaces:prior.fixtures[1].surfaces,
    rejected:prior.fixtures[1].observations.filter(r=>r.envelope.poseRejected).length,
    observations:prior.fixtures[1].observations.length},
  placement:route==='edge'?[-532,104,445]:[-650,128,503],
  directControllerPerch:direct,recoveryEnabled:recovery,
  translation:route==='z'?[-650,100,500]:null,
  limit:route==='z'?'Explicit rigid translation and actual player seed, trusted natural requests, unmodified world. NOT reproduction of original direct-controller 11/37 fixture.':'Exact slopeflow49 finite mesh and oracle, new edge approach 2m inside x=-530 boundary.',
  inheritedHarnessSHA256:hash(readFileSync(base)),adapterSHA256:hash(source)},null,2));
writeFileSync(resolve(out,'adapter.mjs'),source);
await import(new URL('file://'+resolve(out,'adapter.mjs')).href);
