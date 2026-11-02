import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandedge72-capture.mjs',import.meta.url),'utf8')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href)).replaceAll('5349','5351')
 .replace("['whole','crown','ground']","['whole','ground','root']")
 .replace('candidate?{woodland72:true}:{woodland71:true}','candidate?{woodland107:true}:{woodland105:true}')
 .replace("candidate?'after72':'before71'","candidate?'after107':'before105'")
 .replace('h.trial.group.children.filter(o=>o.isInstancedMesh)','h.trial.group.children.filter(o=>o.isInstancedMesh&&o.name.startsWith("woodland78-native-cell-"))')
 .replace('batches.length!==4||batches.some(b=>b.count!==40)','batches.length!==72||batches.reduce((s,b)=>s+b.count,0)!==800')
 .replace("else g.__cam([31,12,609],[23,8,588]);","else if(view==='root'){const y=g.__ground(18.8,580);g.__cam([23,y+1.5,587],[18.8,y+.3,580]);}else g.__cam([31,12,609],[23,8,588]);")
 .replace('assert.deepEqual(result.state,before);','assert.equal(result.state.collision-before.collision,result.asset.woodland107.replacement.collisionTriangleDelta);assert.notEqual(result.state.collision,before.collision);assert.deepEqual({...result.state,collision:before.collision},before);')
 .replace('same camera/time/hero/body/lights/collision/terrain','same camera/time/hero/body/lights/terrain; intentional measured collision replacement');
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));process.exit(process.exitCode??0);
