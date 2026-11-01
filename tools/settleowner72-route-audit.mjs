// Fail closed on the original route's missing restart state. No simulation,
// sparse-pose substitute, browser, benchmark or invented restored history.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const [fixture,checkpoint]=process.argv.slice(2).map(p=>resolve(p));
const root=new URL('../',import.meta.url).pathname,start=performance.now();
const hash=b=>createHash('sha256').update(b).digest('hex');
const receipt={started:new Date().toISOString(),fixture,wallLimitMs:180000,
 requestedPhase:'original continuous second-settle',requestedSteps:480,stepSeconds:1/120,
 simulationStepsExecuted:0,browserStarted:false,substitutedSparseFixture:false};
const save=(phase,extra={})=>writeFileSync(checkpoint,JSON.stringify({...receipt,
 ...extra,phase,elapsedMs:performance.now()-start},null,2));
save('inspecting-original-source');
try{
 const route=readFileSync(resolve(root,'tools/covertraversal68-game.mjs'),'utf8');
 const main=readFileSync(resolve(root,'src/main.js'),'utf8');
 const collision=readFileSync(resolve(root,'src/world/collision.js'),'utf8');
 const poseBytes=readFileSync(resolve(fixture,'05-second-approach-pose.json'));
 const pose=JSON.parse(poseBytes),game=JSON.parse(readFileSync(resolve(fixture,'game.json')));
 assert(route.includes("await step(480,'second-settle')"));
 assert(route.includes('page.evaluate(({n,phase})'));
 assert(main.includes('while (simTime < target && guard < 400000) { step(FIXED); guard++; }'));
 assert.equal(pose.meshes.reduce((n,m)=>n+(m.index?.length??m.position.length/3)/3,0),79088);
 const facts={sourceSha256:hash(collision),routeSourceSha256:hash(route),mainSourceSha256:hash(main),
  poseSha256:hash(poseBytes),savedPoseFields:Object.keys(pose),
  savedMeshFields:Object.keys(pose.meshes[0]),savedSupportFields:Object.keys(pose.support),
  savedPoseCount:readdirSync(fixture).filter(n=>n.endsWith('-pose.json')).length,
  meshes:pose.meshes.length,triangles:79088,retainedCoverCount:pose.envelope.spheres,
  originalRouteStatus:game.status,originalError:game.error?.split('\n')[0]};
 save('retained-state-inventoried',facts);
 const missing=[
  {owner:'original route driver',source:'tools/covertraversal68-game.mjs:166-178,245-258; src/main.js:320-345,624-629',
   absent:'Existing route calls a live page/window simulation. No browserless adapter restores its exact full initial state and advances the unchanged main.step graph.'},
  {owner:'simulation clock and live input',source:'src/main.js:307-336; tools/covertraversal68-game.mjs:239',
   absent:['simTime','acc','current input/action/tour state and exact startup/teleport step boundary']},
  {owner:'FlightController',source:'src/dragon/flight.js:68-111',
   absent:['t','speed','verticalSpeed','turnRate','quaternion','targetAlt','mode','modeT',
    'nextModeIn','flapPhase','burst','manualBlend','perchY','arrivalRevision','input','_target']
    .filter(k=>!Object.hasOwn(pose,k))},
  {owner:'Dragon rig/support history',source:'src/world/collision.js:271-277; src/dragon/dragon.js:1733-1742,1813-1815',
   absent:['rig.j','rig.neckPitchSum','_supportBlend','_supportArrivalRevision']},
  {owner:'membrane continuity',source:'src/dragon/parts.js:392-400,495-539; src/world/collision.js:271-274',
   absent:['_prev','_cur','_lagOrigin','_lagNormal','_lagAxis','_lagTangent','_hingeReady','_palette']},
  {owner:'persistent collision history',source:'src/world/collision.js:225-233,847-895,1060-1145,1480-1520',
   absent:['histories actor entry and accepted predecessor maps','posedCoverCache permanent children/parent/tight/edge identity',
    'complete118595 ordered accepted covers, source identities, world centres/radii and hierarchy',
    'previous/posedPositions/exactSupports/poseTransactions/contactAdvancement identity relationships'],
   evidence:'coverProof contains per-mesh count/range proof, not restorable source ancestry; inspectTriangleCovers exports observations, not an importer'},
  {owner:'complete registered original world',source:'tools/covertraversal68-game.mjs:40-65,197-213',
   absent:'Pose contains original-world clearance/count/highest-triangle summaries, not complete baked triangles, loaded-asset/registration identity and terrain envelope at the restart boundary.'}
 ];
 assert(!Object.hasOwn(pose,'rig') && !Object.hasOwn(pose,'membranes'));
 assert(!Object.hasOwn(pose,'collisionHistory') && !Object.hasOwn(pose,'simTime'));
 save('BLOCKED_MISSING_ORIGINAL_HISTORY',{...facts,missing,
  routeExecuted:false,routeGate:'UNVERIFIED_ORIGINAL_FAIL_RETAINED',
  limit:'No substitute run. A from-start browserless extraction could be future work, but the current source harness and retained files do not establish identical state/history.'});
 console.log({status:'BLOCKED_MISSING_ORIGINAL_HISTORY',simulationStepsExecuted:0,
  missingOwners:missing.map(m=>m.owner),checkpoint});
 process.exitCode=2;
}catch(error){
 save('AUDIT_ERROR',{error:String(error)});
 throw error;
}
