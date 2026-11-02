import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandedge72-capture.mjs',import.meta.url),'utf8');
source=source.replaceAll('5349','5351')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace("['whole','crown','ground']","['whole','contact','detail']")
 .replace('[false,true]',"['source','84','85']")
 .replace('candidate?{woodland72:true}:{woodland71:true}',"candidate==='84'?{woodland84:true}:{woodland85:true,original85:candidate==='source'}")
 .replace('h.trial.group.children.filter(o=>o.isInstancedMesh)','h.trial.group.children.filter(o=>o.isInstancedMesh&&o.name.startsWith("woodland78-native-cell-"))')
 .replace('batches.length!==4||batches.some(b=>b.count!==40)','batches.length!==72||batches.reduce((s,b)=>s+b.count,0)!==800')
 .replace("if(view==='whole')g.__cam([49,28,626],[24,12,586]);","if(view==='whole')g.__cam([48,30,648],[28,15,604]);")
 .replace("else if(view==='crown')g.__cam([32,y+10,593],[24,y+10,584]);","else if(view==='contact'){const y=g.__ground(14,607);g.__cam([28,y+7,642],[27,y+5,606]);}")
 .replace('else g.__cam([31,12,609],[23,8,588]);','else {const y=g.__ground(14,607);g.__cam([20,y+4,619],[14,y+2.5,607]);}')
 .replace("(candidate?'after72':'before71')","candidate")
 .replace('if(!candidate)before=result.state;', "if(candidate==='source')before=result.state;")
 .replace("'same camera/time/hero/body/lights/collision/terrain '+view","'same camera/time/hero/body/lights/collision/terrain '+view+' '+candidate");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
