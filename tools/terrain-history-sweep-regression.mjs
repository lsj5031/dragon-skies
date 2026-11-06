import fs from 'node:fs';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url).pathname.replace(/\/$/,'');

const T=await import('file://'+root+'/node_modules/three/build/three.module.js');
const source=fs.readFileSync(root+'/src/world/collision.js','utf8');
async function load(text) {
 text=text.replace("from 'three'",`from 'file://${root}/node_modules/three/build/three.module.js'`)
 .replace("from './triangle-contact.js'",`from 'file://${root}/src/world/triangle-contact.js'`);
 return (await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'))).createCollision;
}
function run(create, hit=false, turn=false, fresh=false, target=1, posed=false) {
 const angle=turn?.18:0;
 const witness=new T.Vector3(0,0,.8).applyAxisAngle(new T.Vector3(0,1,0),angle).lerp(new T.Vector3(target,0,0),.5);
 const terrain=new T.Mesh(new T.BufferGeometry().setFromPoints(hit==='gap'?[
  new T.Vector3(.63,0,.63),new T.Vector3(.67,0,.63),new T.Vector3(.65,0,.67)]:hit==='padding'?[
  new T.Vector3(.48,-.031,.38),new T.Vector3(.52,-.031,.38),new T.Vector3(.5,-.031,.42)]:hit?[
  witness.clone().add(new T.Vector3(-.02,0,-.02)),witness.clone().add(new T.Vector3(.02,0,-.02)),witness.clone().add(new T.Vector3(0,0,.02))]:[
  new T.Vector3(.28,-.25,-.02),new T.Vector3(.32,-.25,-.02),new T.Vector3(.3,-.25,.02)]));
 const near=new T.Mesh(new T.BoxGeometry(20,.02,20));near.position.y=-.27;
 const collision=create({terrain,sources:[near]}),group=new T.Group();
 const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(9,3).setUsage(T.DynamicDrawUsage));
 const mesh=new T.Mesh(geometry);mesh.name='membrane1';group.add(mesh);
 const f={position:new T.Vector3(),perched:true,speed:0,verticalSpeed:0,targetAlt:0,state:{}};
 if(posed){
  collision.beginStep(f);collision.protectObject(group,f);
  collision.usePosedBodyEnvelope(f);
 }
 const step=(points,angle=0)=>{
  collision.beginStep(f);geometry.attributes.position.array.set(points.flat());geometry.attributes.position.needsUpdate=true;
  group.rotation.y=angle;group.position.copy(f.position);
  const response=collision.protectObject(group,f);
  return {response,root:f.position.toArray()};
 };
 const rows=[];
 if(!fresh)rows.push(step([[-1,0,-.0001],[1,0,-.0001],[0,0,.0001]]));
 rows.push(step([[-.0001,0,-1],[.0001,0,-1],[0,0,1]],turn?.18:0));
 // Turn again during deformation; inverse local coordinates keep the exact
 // proposed world point fixed. Both matrices participate in the sweep proof.
 const acceptedPoint=new T.Vector3(0,0,.8).applyMatrix4(mesh.matrixWorld);
 if(hit===true)assert(new T.Triangle(...[0,1,2].map(i=>
  new T.Vector3().fromBufferAttribute(geometry.attributes.position,i))).containsPoint(new T.Vector3(0,0,.8)));
 const a=turn?.36:0,point=[target*Math.cos(a),0,target*Math.sin(a)];
 rows.push(step([point,point,point],a));
 if(hit===true){
  const proposedPoint=new T.Vector3().fromBufferAttribute(geometry.attributes.position,0).applyMatrix4(mesh.matrixWorld);
  assert(acceptedPoint.lerp(proposedPoint,.5).distanceTo(witness)<1e-6,'actual source point crosses at t=.5');
  const terrainFace=new T.Triangle(...[0,1,2].map(i=>new T.Vector3().fromBufferAttribute(terrain.geometry.attributes.position,i)));
  assert(terrainFace.containsPoint(witness),'half-time witness lies in the finite terrain triangle');
 }
 return rows;
}
const create=await load(source);
const clear=run(create),crossing=run(create,true),turnClear=run(create,false,true),turnCrossing=run(create,true,true);
const unsafe=source.replace('sweptSourceTerrain(s, old, point, ground, spendNarrowphase, terrainSweep)',
 'ground.sweep(old.center, old.r, point, s.r)');
assert.notEqual(unsafe,source);
const falseBlock=run(await load(unsafe));
const exhausted=run(await load(source.replace('budget: 65536','budget: 2')),true);
assert.equal(clear.at(-1).response.spheres,1);
assert.equal(clear.at(-1).response.blocked,false);
assert.equal(clear.at(-1).response.recovering,false);
assert(clear.at(-1).response.terrainSweep.discharged>0);
assert(falseBlock.at(-1).response.blocked,'scalar-only retirement retains artificial terrain blockage');
assert(crossing.at(-1).response.blocked,'real between-endpoint crossing stays blocked');
assert(turnClear.at(-1).response.blocked===false);
assert(turnCrossing.at(-1).response.blocked,'turn/deformation crossing stays blocked');
assert.equal(crossing.at(-1).response.narrowphase.exhausted,false,'positive witness reaches a fine hit, not budget truncation');
assert.equal(turnCrossing.at(-1).response.narrowphase.exhausted,false);
assert(exhausted.at(-1).response.narrowphase.exhausted&&exhausted.at(-1).response.recovering);
const fallback = run(create,'gap',false,true);
assert.equal(fallback.at(-1).response.blocked,false,'source-specific finer capsules can clear an overlapping hull');
assert(fallback.at(-1).response.terrainSweep.refined>0);
assert.equal(fallback.at(-1).response.narrowphase.exhausted,false);
const padding = run(create,'padding',false,true);
assert(padding.at(-1).response.blocked,'full old descendant radii, not skin alone, remain protected');
const posed=run(create,false,false,true,1,true);
assert(posed[0].response.spheres>1);
assert.equal(posed.at(-1).response.spheres,posed[0].response.spheres,'posed triangle-evidence frontier is not retired');
const mutants = [
 ['endpoint-only-hull', source.replace('      bounds.expandByPoint(point);','      // Dropped accepted endpoint hull.'), text=>{
   assert(run(text,true,false,true,25).at(-1).response.blocked);
 }],
 ['ignore-fine-contact', source.replace('if (!ground.sweep(prior.center, prior.r, end, s.r))','if (false)'), text=>{
   assert(run(text,true,false,true).at(-1).response.blocked);
 }],
 ['uncharged-refinement', source.replace('if (!spend()) { stats.exhausted = true; return false; }','if (false) { stats.exhausted = true; return false; }'), text=>{
   assert(run(text,true,false,true).at(-1).response.narrowphase.exhausted);
 }],
 ['shrink-descendant-padding', source.replace('descendantRadius = Math.max(descendantRadius, r);','descendantRadius = 0;'), text=>{
   assert(run(text,'padding',false,true).at(-1).response.blocked);
 }],
 ['retire-posed-evidence', source.replace('(recordTriangles || !binary || node.r > .04)',
   '(!binary || node.r > .04)'), text=>{
   const rows=run(text,false,false,true,1,true);
   assert.equal(rows.at(-1).response.spheres,rows[0].response.spheres);
 }],
];
const killed=[];
for(const[name,mutated,check]of mutants){
 assert.notEqual(mutated,source,name+' applies');
 const bounded=name==='uncharged-refinement'?mutated.replace('budget: 65536','budget: 2'):mutated;
 let failed=false;
 try{check(await load(bounded));}catch(error){if(!(error instanceof assert.AssertionError))throw error;failed=true;}
 assert(failed,name+' must be detected');killed.push(name);
}
console.log(JSON.stringify({pass:true,clearFrontier:clear.map(x=>x.response.spheres),trueCrossingFraction:.5,
 turnCrossingBlocked:true,sourceHullClear:true,finerClear: fallback.at(-1).response.terrainSweep,
 oldPaddingProtected:true,budgetExhaustionSafe:true,posedEvidenceRetained:true,mutantsKilled:killed}));
