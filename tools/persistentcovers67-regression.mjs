import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import * as T from 'three';
const source=readFileSync(new URL('../src/world/collision.js',import.meta.url),'utf8');
async function load(mutant=false){
 let text=source.replace("from 'three'",`from ${JSON.stringify(import.meta.resolve('three'))}`)
  .replace('    inspectTriangleCovers:', '    ownerProbe: signedCoverOwner, correctionProbe: signedTangentCorrection,\n    inspectTriangleCovers:');
 if(mutant)text=text.replace('      page.clear = true;', '      return true;');
 return (await import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'))).createCollision;
}
function run(create){
 const floor=new T.Mesh(new T.PlaneGeometry(8,8));floor.rotation.x=-Math.PI/2;
 const roof=new T.Mesh(new T.PlaneGeometry(2,2));roof.rotation.x=-Math.PI/2;roof.position.y=.3;
 const slope=roof.clone();slope.position.x=-2;slope.rotation.x+=.4;
 const c=create({sources:[floor,roof,slope],geometricCoverRefinement:true});
 const support=new T.Plane(new T.Vector3(0,1,0),0);
 let cases=0,clears=0,mismatches=0;
 for(const posed of [false,true])for(const x of [-24,-1.102001,-1.1,-1.099999,0,1.099999,1.1,1.102001,24])
  for(const y of [-.1,.100999,.101001,.25,.401001,1])
   for(const dr of [-.02,0,.02]){
    // Cross page boundaries, preserving order and distinct endpoint radii.
    const covers=Array.from({length:130},(_,i)=>({
     center:new T.Vector3(x+(i%3)*.000001,y,i<64?0:12),r:.1+dr,
     previous:{center:new T.Vector3(x,y-.01,i<64?0:12),r:.1},
    }));
    const owner=c.ownerProbe(covers,support,posed);
    for(const move of [new T.Vector3(.2,-.15,.01),new T.Vector3(-.2,.15,0),new T.Vector3(0,0,0)])
     for(const i of [0,63,64,129])for(const direction of [null,new T.Vector3(1,0,0)]){
      const s=covers[i],a=posed?s.previous:s,b=s.center.clone().add(move);
      const clear=owner(i,move),expected=c.correctionProbe(a.center,b,a.r,s.r,support,direction);
      const actual=c.correctionProbe(a.center,b,a.r,s.r,support,direction,clear);
      cases++;clears+=Number(clear);
      if(JSON.stringify(actual)!==JSON.stringify(expected))mismatches++;
     }
   }
 return {cases,clears,mismatches};
}
const actual=run(await load());assert.equal(actual.mismatches,0);assert(actual.clears>0);
const negative=run(await load(true));assert(negative.mismatches>0,'unsafe owner rejection must be killed');
const result={passed:true,...actual,unsafeOwnerNegativeKilled:true,negativeMismatches:negative.mismatches,
 scope:'Exact immutable shared finite-support owner, changing radius, direction, movement, pose endpoints and page boundaries'};
writeFileSync(resolve(process.argv[2]),JSON.stringify(result,null,2));console.log(result);
