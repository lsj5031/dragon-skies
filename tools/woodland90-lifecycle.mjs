import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodland88-lifecycle.mjs',import.meta.url),'utf8');
source=source.replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replaceAll('h.load({woodland88:true})','h.load({woodland90:true})')
 .replace('const baseline=await h.load({woodland79:true})','const baseline=await h.load({woodland89:true})')
 .replace('if(o.isInstancedMesh)list.push','if(o.isInstancedMesh&&!o.name.startsWith("woodland76-native-fern-"))list.push')
 .replace('const actors=signature(),placements=JSON.stringify(baseline.placements);',`
  const plantFrames=()=>{const a=[];h.trial.group.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('woodland76-native-fern-'))a.push({name:o.name,count:o.count,m:Array.from(o.instanceMatrix.array)});});return a;};
  const beforePlants=plantFrames(),beforePlacements=baseline.woodland79.placements;
  const actors=signature(),placements=JSON.stringify(baseline.placements);`)
 .replace("if(s.triangles!==baseline.triangles-19156||s.woodland88.removedMaskBytes!==16777216)throw Error('Overlay subtraction mismatch');",`
  if(s.triangles!==baseline.triangles||s.woodland90.relocatedFerns!==144||s.woodland89.fieldBytes!==262144)throw Error('Physical90 resource budget mismatch');
  const afterPlants=plantFrames();let relocated=0,retained=0;
  if(afterPlants.length!==beforePlants.length)throw Error('Fern batch count changed');
  for(let k=0;k<beforePlants.length;k++){
    const a=beforePlants[k],b=afterPlants[k];if(a.name!==b.name||a.count!==b.count)throw Error('Fern source/batch changed');
    for(let j=0;j<a.count;j++){
      const start=j*16;
      for(let c=0;c<16;c++)if(![12,13,14].includes(c)&&a.m[start+c]!==b.m[start+c])throw Error('Source fern scale/yaw changed');
      const same=[12,13,14].every(c=>a.m[start+c]===b.m[start+c]);same?retained++:relocated++;
      const index=j*beforePlants.length+k,old=beforePlacements[index],p=s.woodland90.placements[index];
      if(old.scale!==p.scale||old.yaw!==p.yaw)throw Error('Authored plant scale/yaw changed');
      if(!same&&(Math.abs((b.m[start+13]-a.m[start+13])-(g.__ground(p.x,p.z)-g.__ground(old.x,old.z)))>.0001))throw Error('Fern root not mounted at same terrain offset');
    }
  }
  if(relocated!==144||retained!==48)throw Error('Base-only assignment removal not144/48');
  for(const p of s.woodland90.placements.filter((_,i)=>i%4!==0))if(p.support<.16||p.support>.72)throw Error('Fern outside boundary support');
 `)
 .replace('208 trees/240 ferns keep exact matrices and near placements','208 tree matrices and48near plants exact;144of192existing ferns translate only,48retained')
 .replace('subtract19156 overlay triangles/16MiB masks','same89geometry/texture/triangle budget; physical144fern redistribution and terrain mounting verified')
 .replace('actorMatricesExact:true','treeMatricesExact:true,relocatedFerns:144,retainedInstancedFerns:48,fernLinearMatricesExact:true');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
