// CPU-only: node tools/consecutive-collision-recovery.mjs OUTPUT_DIR [--require-complete-first-tick]
// This observes recovery and preserves its unresolved first-tick budget gate; it is not a runtime fix.
import {registerHooks} from 'node:module';
const target=new URL('./nonlinear-intratick-regression.mjs',import.meta.url).href;
const bootstrap='data:text/javascript,'+encodeURIComponent(`import {registerHooks} from 'node:module';
registerHooks({load(url,context,next){const result=next(url,context);
if(!url.endsWith('/tools/world-passage-regression.mjs'))return result;
return {...result,source:String(result.source).split('const {createWorld,Dragon}=await import(')[0]};}});`);
const appended=String.raw`
{
 const fresh=()=>{const a=make(position);collision.beginStep(a.flight);collision.protectObject(a.group,a.flight);
  collision.beginStep(a.flight);a.update(h,{captureEvaluation:true});return a;};
 const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
 const hash=a=>createHash('sha256').update(bytes(a)).digest('hex');
 const embedded=()=>{const a=fresh(),f=a.flight;f.arrive(f.position.clone(),f.heading);f.perch();
  for(let i=0;i<6;i++){collision.beginStep(f);a.update(h);}f.takeOff();f.arrive(f.position.clone(),f.heading);return a;};
 const {trianglesWithinSkin}=await import(root+'/src/world/triangle-contact.js');
 // Fixed fixture bound is checked on every queried actor triangle, not assumed.
 const bound=new T.Box3(new T.Vector3(540,-20,70),new T.Vector3(620,170,170));
 const cells=new Map(),size=2,key=(x,z)=>x+','+z;let registered=0,local=0;
 for(const g of [marks.group,rocks.mesh,map.coast.group]){
  g.updateMatrixWorld(true);g.traverse(n=>{if(!n.isMesh)return;const p=n.geometry.attributes.position,idx=n.geometry.index;
   for(let at=0;at<(idx?.count??p.count);at+=3){
    registered++;const tri=new T.Triangle(...[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(at+k):at+k).applyMatrix4(n.matrixWorld)));
    const box=new T.Box3().setFromPoints([tri.a,tri.b,tri.c]);if(!bound.intersectsBox(box))continue;
    const item={id:local++,mesh:n.name,index:at/3,tri,box};
    for(let x=Math.floor(Math.max(bound.min.x,box.min.x)/size);x<=Math.floor(Math.min(bound.max.x,box.max.x)/size);x++)
     for(let z=Math.floor(Math.max(bound.min.z,box.min.z)/size);z<=Math.floor(Math.min(bound.max.z,box.max.z)/size);z++){
      const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(item);
     }
   }
  });
 }
 assert.equal(registered,collision.triCount,'All registered rendered solid triangles represented');
 const vertexContainment=a=>{let count=0;const v=new T.Vector3();a.group.updateMatrixWorld(true);
  a.group.traverse(n=>{if(n.isMesh){const p=n.geometry.attributes.position;for(let i=0;i<p.count;i++)
   if(collision.insideAbove(v.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld)))count++;}});return count;};
 const intersections=buffer=>{
  const tri=new T.Triangle(),box=new T.Box3();let hits=0,pairs=0;const witness=[];
  for(let at=0;at<buffer.length;at+=9){
   [tri.a,tri.b,tri.c].forEach((v,i)=>v.fromArray(buffer,at+i*3));box.setFromPoints([tri.a,tri.b,tri.c]);
   assert(bound.containsBox(box),'Actor must stay within complete oracle fixture bound');
   const seen=new Set();
   for(let x=Math.floor(box.min.x/size);x<=Math.floor(box.max.x/size);x++)for(let z=Math.floor(box.min.z/size);z<=Math.floor(box.max.z/size);z++)
    for(const s of cells.get(key(x,z))??[]){
     if(seen.has(s.id))continue;seen.add(s.id);if(!box.intersectsBox(s.box))continue;pairs++;
     if(trianglesWithinSkin(tri,s.tri,0)){hits++;if(witness.length<2)witness.push({actorTriangle:at/9,solidMesh:s.mesh,solidTriangle:s.index});}
    }
  }return {hits,pairs,witness};
 };
 const reduced=process.argv.includes('--require-complete-first-tick'),steps=reduced?1:16;
 const specifications=reduced?[['arrival',h]]:[['arrival',h],['lowfps',1/20],['fast-turn',1/30],['clear',h],['clear-fast',1/10],
  ['standing',h],['standing-lowfps',1/20],['long-turn',1/10],['descending-turn',1/20]];
 const cases={};
 for(const [name,dt]of specifications){
  const actor=name.startsWith('clear')?fresh():embedded(),f=actor.flight;
  if(name.startsWith('standing'))f.perch();
  if(name==='lowfps'){f.input.manual=true;f.input.turn=1;f.turnRate=.6;f.speed=60;}
  if(name==='fast-turn'||name==='long-turn'){f.input.manual=true;f.input.turn=-1;f.turnRate=-.8;f.speed=95;f.burst=3;}
  if(name==='descending-turn'){f.input.manual=true;f.input.pitch=-1;f.input.turn=1;f.manualBlend=1;f.speed=60;}
  if(name==='clear-fast'){f.arrive(f.position.clone().add(new T.Vector3(0,100,0)),f.heading);f.input.manual=true;f.input.turn=1;f.speed=95;f.turnRate=.8;}
  const ticks=[];
  for(let i=0;i<steps;i++){
   collision.beginStep(f);const start=f.position.toArray();actor.update(dt);
   const before=vertexContainment(actor),beforeOracle=name==='arrival'&&i===0?intersections(actorTriangles(actor.group)):null;
   const proposal=f.position.toArray(),response=collision.protectObject(actor.group,f);
   const after=vertexContainment(actor),buffer=actorTriangles(actor.group),oracle=intersections(buffer);
   const stable=Object.fromEntries(Object.entries(response).filter(([k])=>!['ms','buildMs','solveMs'].includes(k)));
   ticks.push({i,start,proposal,position:f.position.toArray(),before,beforeOracle,after,oracle,response:stable,worldSha256:hash(buffer)});
   if([0,3,15].includes(i))writeFileSync(out+name+'-'+i+'.f64',bytes(buffer));
  }cases[name]={dt,ticks};
 }
 const report={status:'ORIGINAL_RECOVERY_CONVERGES_WITH_FIRST_TICK_BUDGET_BLOCKER',cases,
  registeredSolidTriangles:registered,oracleLocalTriangles:local,productionModified:false,
  continuousFullrig:false,CPUstrict:'FAILED',fullrig:'OPEN',nativeGPU:'unknown',CGaccepted:false};
 writeFileSync(out+'consecutive-recovery.json',JSON.stringify(report,null,2));
 for(const [name,c]of Object.entries(cases))for(const t of c.ticks){
  assert.equal(t.after,0,'No remaining contained vertex '+name+'/'+t.i);
  assert.equal(t.oracle.hits,0,'No actual registered-solid triangle intersection '+name+'/'+t.i);
  assert((t.response.narrowphase?.work??0)<=65536,'Finite query budget '+name+'/'+t.i);
  if(name.startsWith('clear'))assert.equal(t.response.pushes,0,'Clear actor must not gain correction '+name+'/'+t.i);
 }
 assert.equal(cases.arrival.ticks[0].before,535);
 assert(cases.arrival.ticks[0].beforeOracle.hits>0,'Oracle must detect actual pre-correction triangle intersections');
 assert.equal(cases.arrival.ticks[0].response.pushes,4);
 assert.equal(cases.arrival.ticks[0].response.narrowphase.exhausted,true);
 assert(cases.arrival.ticks.slice(1).every(t=>!t.response.narrowphase?.exhausted&&t.response.pushes===0));
 console.log('CONSECUTIVE_ORIGINAL_RECOVERY_PASS',specifications.length*steps,'endpoints');
 if(process.argv.includes('--require-complete-first-tick'))assert.equal(cases.arrival.ticks[0].response.narrowphase.exhausted,false,
  'BLOCKER: first-tick contact proof exhausts its finite budget; this is not a reproduced penetration or oscillation');
}`;
registerHooks({load(url,context,next){const result=next(url,context);if(url!==target)return result;
 let source=String(result.source).split('const d=make(position);')[0];
 const command="execFileSync(process.execPath,[root+'/tools/world-passage-regression.mjs',out+'world'],{stdio:'pipe'});";
 if(source.split(command).length!==2)throw Error('CPU world bootstrap marker not unique');
 source=source.replace(command,"execFileSync(process.execPath,['--import',"+JSON.stringify(bootstrap)+",root+'/tools/world-passage-regression.mjs',out+'world'],{stdio:'pipe'});");
 return {...result,source:source+'\n'+appended};}});
await import(target);
