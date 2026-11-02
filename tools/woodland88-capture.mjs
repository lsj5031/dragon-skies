import {readFileSync} from 'node:fs';
let source=readFileSync(new URL('./woodlandedge72-capture.mjs',import.meta.url),'utf8');
source=source.replaceAll('5349','5351')
 .replace("'./woodlanddepth71-browser.mjs'",JSON.stringify(new URL('./woodlanddepth71-browser.mjs',import.meta.url).href))
 .replace("['whole','crown','ground']",process.argv.includes('--root')?"['root']":"['whole','ground']")
 .replace("else g.__cam([31,12,609],[23,8,588]);","else if(view==='root'){const y=g.__ground(18.8,580);g.__cam([23,y+1.5,587],[18.8,y+.3,580]);}else g.__cam([31,12,609],[23,8,588]);")
 .replace('candidate?{woodland72:true}:{woodland71:true}','candidate?{woodland88:true}:{woodland79:true}')
 .replace('h.trial.group.children.filter(o=>o.isInstancedMesh)','h.trial.group.children.filter(o=>o.isInstancedMesh&&o.name.startsWith("woodland78-native-cell-"))')
 .replace('batches.length!==4||batches.some(b=>b.count!==40)','batches.length!==72||batches.reduce((s,b)=>s+b.count,0)!==800')
 .replace("(candidate?'after72':'before71')","(candidate?'after88':'before79')")
 .replace("const png=r.domElement.toDataURL('image/png'),d=g.__dragon.instance;",
  "const png=r.domElement.toDataURL('image/png'),d=g.__dragon.instance;r.info.autoReset=false;r.info.reset();g.__cam();r.getContext().finish();const allPasses={...r.info.render};r.info.autoReset=true;")
 .replace("render:{...r.info.render}","render:{...r.info.render},allPasses")
 .replace("'same camera/time/hero/body/lights/collision/terrain '+view","'same camera/time/hero/body/lights/collision/terrain '+view");
await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
