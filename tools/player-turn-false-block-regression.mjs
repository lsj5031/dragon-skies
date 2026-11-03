// CPU-only: node tools/player-turn-false-block-regression.mjs OUTPUT_DIR [--legacy]
// --legacy retains the former no-memo provider and must fail the clear-turn gate.
import {registerHooks} from 'node:module';
const legacy=process.argv.includes('--legacy');
const body=String.raw`
 const stable=r=>Object.fromEntries(Object.entries(r).filter(([k])=>!['ms','buildMs','solveMs'].includes(k)));
 function clearance(buffer){
  const tri=new T.Triangle(),box=new T.Box3();let upper=.25,lower=.25,found=false,witness=null;
  for(let at=0;at<buffer.length;at+=9){
   [tri.a,tri.b,tri.c].forEach((v,i)=>v.fromArray(buffer,at+i*3));
   box.setFromPoints([tri.a,tri.b,tri.c]).expandByScalar(upper);assert(bound.containsBox(box));
   const seen=new Set();
   for(let x=Math.floor(box.min.x/size);x<=Math.floor(box.max.x/size);x++)
    for(let z=Math.floor(box.min.z/size);z<=Math.floor(box.max.z/size);z++)
     for(const s of cells.get(key(x,z))??[]){
      if(seen.has(s.id))continue;seen.add(s.id);if(!box.intersectsBox(s.box))continue;
      if(!trianglesWithinSkin(tri,s.tri,upper))continue;
      let lo=0,hi=upper;
      for(let k=0;k<28;k++){const mid=(lo+hi)/2;if(trianglesWithinSkin(tri,s.tri,mid))hi=mid;else lo=mid;}
      lower=Math.min(lower,lo);upper=hi;found=true;
      witness={actorTriangle:at/9,worldMesh:s.mesh,worldTriangle:s.index};
     }
  }return {lowerBound:lower,upperBound:found?upper:null,witness};
 }
 const requested=position.clone().add(new T.Vector3(1,0,-1)),a=make(requested),f=a.flight;
 f.heading=0;f.turnRate=.26;f.input={turn:1,pitch:0,sprint:true,manual:true,held:Infinity};f.speed=34;
 const input={...f.input},identity=f;a.update(0);collision.beginStep(f);
 const initial=stable(collision.protectObject(a.group,f));assert.equal(initial.pushes,0);
 assert.equal(vertexContainment(a),0);assert.equal(intersections(actorTriangles(a.group)).hits,0);
 const ticks=[];
 for(let i=0;i<6;i++){
  collision.beginStep(f);a.update(h);const proposal=actorTriangles(a.group);
  const pre={contained:vertexContainment(a),oracle:intersections(proposal)};
  if(!i){pre.clearance=clearance(proposal);writeFileSync(out+'clear-proposal.f64',bytes(proposal));}
  const response=stable(collision.protectObject(a.group,f)),buffer=actorTriangles(a.group);
  const post={contained:vertexContainment(a),oracle:intersections(buffer)};
  ticks.push({i,position:f.position.toArray(),pre,response,post,sha256:hash(buffer)});
  assert.equal(f,identity);assert.deepEqual(f.input,input);
 }
 const recovery=embedded(),recoveryTicks=[];
 for(let i=0;i<16;i++){
  collision.beginStep(recovery.flight);recovery.update(h);
  const before=vertexContainment(recovery),response=stable(collision.protectObject(recovery.group,recovery.flight));
  const buffer=actorTriangles(recovery.group),after=vertexContainment(recovery),oracle=intersections(buffer);
  recoveryTicks.push({i,before,after,oracle,response,sha256:hash(buffer)});
 }
 const sources=Object.fromEntries(['world/collision.js','dragon/dragon.js','dragon/flight.js'].map(file=>[file,
  createHash('sha256').update(readFileSync(root+'/src/'+file)).digest('hex')]));
 const report={scenario:'Delta gold high-speed right-turn false correction',requested:requested.toArray(),
  dt:h,input,initial,ticks,recoveryTicks,actorTriangles:79088,worldTriangles:registered,sources,
  continuousCertified:false,CPUstrict:'FAILED',fullrig:'OPEN'};
 writeFileSync(out+'player-turn-false-block.json',JSON.stringify(report,null,2));
 assert(ticks[0].pre.clearance.lowerBound>.23,'Complete rendered rig has more than original3cm skin clearance');
 assert.equal(ticks[0].response.pushes,0,'Clear actual player turn must not gain a budget-induced push');
 assert.equal(ticks[0].response.displacement,0);
 assert.equal(ticks[0].response.narrowphase.exhausted,false);
 assert(ticks.some(t=>t.pre.oracle.hits>0&&t.response.pushes>0),'Actual later gold contact still responds');
 for(const t of ticks){assert.equal(t.post.contained,0);assert.equal(t.post.oracle.hits,0);assert(t.response.narrowphase.work<=65536);}
 assert.equal(recoveryTicks[0].before,535,'Original actual embedded actor remains a positive control');
 assert(recoveryTicks[0].response.pushes>0);
 for(const t of recoveryTicks){assert.equal(t.after,0);assert.equal(t.oracle.hits,0);assert(t.response.narrowphase.work<=65536);}
 console.log('PLAYER_TURN_FALSE_BLOCK_PASS clear turn, actual later contact and16 embedded recovery endpoints');
`;
registerHooks({load(url,context,next){
 const result=next(url,context);if(!url.endsWith('/tools/consecutive-collision-recovery.mjs'))return result;
 let s=String(result.source),a=s.indexOf(' const reduced='),b=s.indexOf('\n}`;',a);
 if(a<0||b<0)throw Error('Consecutive fixture changed');s=s.slice(0,a)+body+s.slice(b);
 s=s.replace('[marks.group,rocks.mesh,map.coast.group]','[marks.group,rocks.mesh,map.coast.group,map.terrain]');
 s=s.replace('new T.Vector3(540,-20,70)','new T.Vector3(540,-100,70)');
 s=s.replace("assert.equal(registered,collision.triCount,'All registered rendered solid triangles represented');",
  "assert.equal(registered,collision.triCount+map.terrain.geometry.index.count/3,'Complete registered solids and terrain');");
 if(legacy)s=s.replace('source:String(result.source).split(',
  "source:String(result.source).replace('const collision=createCollision({','const collision=createCollision({memoizeContainment:false,').split(");
 return {...result,source:s};
}});
await import('./consecutive-collision-recovery.mjs');
