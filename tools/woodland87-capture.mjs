import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandedge72-capture.mjs',import.meta.url),'utf8');
source=source.replaceAll('5349','5351')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace("['whole','crown','ground']",process.argv.includes('--root')?"['root']":"['whole','contact','detail']")
 .replace('[false,true]',"['87','85','86']")
 .replace('candidate?{woodland72:true}:{woodland71:true}',
  "candidate==='87'?{woodland87:true,timeoutMs:30000}:candidate==='86'?{woodland86:true}:{woodland85:true}")
 .replace('h.trial.group.children.filter(o=>o.isInstancedMesh)','h.trial.group.children.filter(o=>o.isInstancedMesh&&o.name.startsWith("woodland78-native-cell-"))')
 .replace('batches.length!==4||batches.some(b=>b.count!==40)','batches.length!==72||batches.reduce((s,b)=>s+b.count,0)!==800')
 .replace("if(view==='whole')g.__cam([49,28,626],[24,12,586]);","if(view==='whole')g.__cam([48,30,648],[28,15,604]);")
 .replace("else if(view==='crown')g.__cam([32,y+10,593],[24,y+10,584]);","else if(view==='contact'){const y=g.__ground(14,607);g.__cam([28,y+7,642],[27,y+5,606]);}")
 .replace('else g.__cam([31,12,609],[23,8,588]);',"else {const y=g.__ground(14,607);if(view==='root')g.__cam([17,y+1.2,612],[14,y+.3,607]);else g.__cam([20,y+4,619],[14,y+2.5,607]);}")
 .replace("(candidate?'after72':'before71')","candidate")
 .replace('if(!candidate)before=result.state;', "if(candidate==='87')before=result.state;")
 .replace('assert.deepEqual(result.state,before);',
  'assert.equal(result.state.collision,candidate==="86"?375720:340933);assert.deepEqual({...result.state,collision:0},{...before,collision:0});')
 .replace("'same camera/time/hero/body/lights/collision/terrain '+view","'same camera/time/hero/body/lights/terrain '+view+' '+candidate");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
