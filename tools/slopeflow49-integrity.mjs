import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const out=resolve(process.argv[2]),repo=new URL('../',import.meta.url);
const read=p=>JSON.parse(readFileSync(resolve(out,p)));
const hash=b=>createHash('sha256').update(b).digest('hex');
const flow=read('flow.json'),provenance=read('provenance.json'),replay=read('replay.json');
assert(['PASS','FAIL'].includes(flow.status));
assert.equal(flow.status,flow.checks.every(c=>c.passed)?'PASS':'FAIL');
assert.equal(replay.status,'PASS');
assert.equal(provenance.executedSHA256,hash(readFileSync(resolve(out,'executed-game.mjs'))));
assert.equal(flow.servedMainSHA256,hash(readFileSync(resolve(out,'served-main.js'))));
assert.equal(provenance.files['tools/slopeflow49-game.mjs'],hash(readFileSync(resolve(out,'harness-source.mjs'))));
assert.equal(provenance.files['tools/slopeflow49-fixture.mjs'],hash(readFileSync(resolve(out,'fixture-source.mjs'))));
for(const [p,sha]of Object.entries(provenance.files))assert.equal(hash(readFileSync(new URL(p,repo))),sha,p);
for(const c of flow.captures){
  const b=readFileSync(c.path);
  assert.equal(b.readUInt32BE(16),1600);assert.equal(b.readUInt32BE(20),900);
  assert.equal(c.sha256,hash(b));
  assert.equal(c.state.physical.triangles,79088);assert.equal(c.state.physical.hidden,0);
  assert(c.state.physical.clear,'every original capture must also clear the measured finite slope');
  assert(c.state.camera.p.length===3&&c.state.camera.q.length===4);
  if(c.state.pose)assert.equal(c.state.pose.sha256,hash(readFileSync(c.state.pose.path)));
}
assert.equal(flow.trusted.filter(e=>e.type==='keydown'&&e.key==='e').length,3);
assert(flow.trusted.every(e=>e.trusted));
const phaseNames=[
  ['approach','00-actualgame-airborne-entry','01-trusted-approach'],
  ['firstLanding','01-trusted-approach','02-first-settled'],
  ['takeoff','02-first-contact-close','03-takeoff-request'],
  ['turn','03-takeoff-request','04-trusted-turn'],
  ['secondLanding','04-trusted-turn','05-second-settled']];
const phases=phaseNames.map(([phase,from,to])=>{
  const a=flow.captures.find(c=>c.name===from),b=flow.captures.find(c=>c.name===to);
  assert(a&&b);
  const rows=flow.observations.filter(r=>r.time>=a.state.row.time&&r.time<=b.state.row.time);
  return {phase,observations:rows.length,rootTranslation:Math.hypot(...a.state.row.root.map((v,i)=>v-b.state.row.root[i])),
    headingChange:b.state.row.heading-a.state.row.heading,
    rejected:rows.filter(r=>r.envelope.poseRejected).length,
    accepted:rows.filter(r=>r.envelope.accepted).length,
    wingSignatures:new Set(rows.map(r=>JSON.stringify(r.wing))).size,
    samePresentedPose:a.state.presentedPoseSHA256===b.state.presentedPoseSHA256,
    endPerched:b.state.perched,contacts:b.state.contacts};
});
assert(phases.every(p=>p.rootTranslation>0&&!p.samePresentedPose&&p.wingSignatures>1));
assert(!phases.find(p=>p.phase==='takeoff').endPerched);
const active=JSON.parse(readFileSync(resolve(out,'../active.json')));
const first=resolve(out,'../natural-02/00-actualgame-airborne-entry.png');
const firstSeconds=statSync(first).mtimeMs/1000-active.started_at;
assert(firstSeconds>=0&&firstSeconds<480,'first actual-game original within eight minutes');
const result={status:'PASS',naturalBehaviorStatus:flow.status,checks:flow.checks.map(({name,passed})=>({name,passed})),
  sourceAndAssetFiles:Object.keys(provenance.files).length,captures:flow.captures.length,
  firstActualGameFrameSeconds:firstSeconds,replayCompletePoses:replay.records.length,
  progress:flow.progress,phases,unresolved:'Single finite 6.84deg slope only; z11/37 and prior hovering cases not closed. strictoutside7max1/membrane/dense244 OPEN. Current exact12 fold0/0 distinct from historical392/373 expectedFAIL. No CG/GPU/FPS claim.'};
writeFileSync(resolve(out,'integrity.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
